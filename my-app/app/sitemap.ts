import type { MetadataRoute } from "next";
import { hostels } from "@/lib/hostels";
import { abs } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: abs("/"), changeFrequency: "weekly", priority: 1, images: [abs("/photos/h7/05.jpg")] },
    { url: abs("/hostel-near-allen-kota"), changeFrequency: "weekly", priority: 0.9, images: [abs("/photos/h1/03.jpg")] },
    ...hostels.map((h) => ({
      url: abs(`/residences/${h.slug}`),
      changeFrequency: "monthly" as const,
      priority: 0.8,
      images: h.photos.slice(0, 10).map((p) => abs(p.src)),
    })),
  ];
}
