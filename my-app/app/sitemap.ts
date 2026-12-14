import type { MetadataRoute } from "next";
import { hostels } from "@/lib/hostels";
import { absUrl, SITE_URL } from "@/lib/seo";

const LAST_MODIFIED = "2026-12-14";

export default function sitemap(): MetadataRoute.Sitemap {
  const residenceEntries: MetadataRoute.Sitemap = hostels.map((h) => {
    const imgs = h.photos.length
      ? h.photos.slice(0, 6).map((p) => absUrl(p.src))
      : h.cover
        ? [absUrl(h.cover)]
        : undefined;

    return {
      url: absUrl(`/residences/${h.slug}`),
      lastModified: LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.9,
      ...(imgs ? { images: imgs } : {}),
    };
  });

  return [
    {
      url: SITE_URL,
      lastModified: LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 1,
      images: [absUrl("/photos/h7/05.jpg"), absUrl("/photos/h1/03.jpg"), absUrl("/photos/h4/13.jpg")],
    },
    ...residenceEntries,
  ];
}
