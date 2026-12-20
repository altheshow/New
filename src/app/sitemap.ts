import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/db";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalog = await getCatalog();
  const base = siteUrl();
  const pages = ["", "/connect", "/trust", "/corrections", "/measurements"].map((path) => ({
    url: `${base}${path || "/"}`,
    changeFrequency: "daily" as const,
    priority: path ? 0.6 : 1,
  }));
  const categories = catalog.categories.map((category) => ({
    url: `${base}/category/${category.slug}`,
    changeFrequency: "daily" as const,
    priority: 0.7,
  }));
  const listings = catalog.listings.map((listing) => ({
    url: `${base}/listing/${listing.id}`,
    changeFrequency: "daily" as const,
    priority: 0.5,
  }));
  return [...pages, ...categories, ...listings];
}
