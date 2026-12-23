/**
 * robots.ts — robots.txt (Next.js metadata file convention).
 * API routes and the login page carry no indexable content.
 */

import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

// Rendered per request: during docker build there is no CMS and no real address,
// and the result would be served as is. The CMS data itself is cached.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/login"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
