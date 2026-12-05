import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const base = origin ? (origin.startsWith("http") ? origin : `https://${origin}`) : "http://localhost:3000";
  return [{ url: base, changeFrequency: "monthly", priority: 1 }];
}
