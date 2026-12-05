import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (!cronSecret || !serviceRoleKey || !supabaseUrl) {
    return NextResponse.json({ error: "Cleanup is not configured." }, { status: 503 });
  }

  if (request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error, count } = await supabase
    .from("game_sessions")
    .delete({ count: "exact" })
    .not("delete_after", "is", null)
    .lte("delete_after", new Date().toISOString());

  if (error) return NextResponse.json({ error: "Could not clean expired sessions." }, { status: 500 });
  return NextResponse.json({ deleted: count ?? 0 });
}
