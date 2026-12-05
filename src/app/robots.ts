import type { MetadataRoute } from "next";

function siteOrigin() {
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!origin) return "http://localhost:3000";
  return origin.startsWith("http") ? origin : `https://${origin}`;
}

export default function robots(): MetadataRoute.Robots {
  const indexable = process.env.NODE_ENV === "production" && process.env.VERCEL_ENV !== "preview";
  return {
    rules: { userAgent: "*", allow: indexable ? "/" : undefined, disallow: ["/admin", "/api/"] },
    sitemap: `${siteOrigin()}/sitemap.xml`,
  };
}
