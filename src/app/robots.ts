import type { MetadataRoute } from "next";

import { absoluteUrl } from "@/lib/site";

// Served at https://clubmc27.tn/robots.txt. The sitemap URL is always the
// canonical domain (see SITE_URL in src/lib/site.ts).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
