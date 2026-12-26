import type { MetadataRoute } from "next";
import { BLOG_LIVE, SITE_URL } from "@/lib/siteConfig";

const PUBLIC_PAGES = ["", "/pricing", "/faq", "/about", "/contact", "/signup", "/login", "/privacy", "/terms", "/cookies"];

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = BLOG_LIVE ? [...PUBLIC_PAGES, "/blog"] : PUBLIC_PAGES;
  return pages.map((path) => ({ url: `${SITE_URL}${path}` }));
}
