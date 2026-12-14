import type { MetadataRoute } from "next";
import { absUrl, SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/api/"],
      },
    ],
    sitemap: absUrl("/sitemap.xml"),
    host: SITE_URL,
  };
}
