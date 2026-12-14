import { genderLabel, hostels, site, type Hostel } from "./hostels";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.gurukriparesidency.com").replace(/\/+$/, "");

export function absUrl(path = "/"): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${clean}`;
}

export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function postalAddress(h?: Hostel) {
  const street = [h?.streetAddress, h?.locality].filter(Boolean).join(", ");
  return {
    "@type": "PostalAddress",
    ...(street ? { streetAddress: street } : h?.area && h.area !== "Kota" ? { streetAddress: h.area } : {}),
    addressLocality: "Kota",
    addressRegion: "Rajasthan",
    ...(h?.postalCode ? { postalCode: h.postalCode } : {}),
    addressCountry: "IN",
  };
}

export function organizationJsonLd() {
  const telephone = site.phone || (site.whatsapp ? `+${site.whatsapp}` : undefined);
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": absUrl("/#organization"),
    name: site.name,
    url: SITE_URL,
    logo: absUrl("/icon.png"),
    ...(telephone ? { telephone } : {}),
    ...(site.email ? { email: site.email } : {}),
    address: postalAddress(),
    sameAs: hostels.map((h) => h.mapUrl),
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": absUrl("/#website"),
    name: site.name,
    url: SITE_URL,
    publisher: { "@id": absUrl("/#organization") },
  };
}

export function residenceListJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Gurukripa Residences in Kota",
    itemListElement: hostels.map((h, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: absUrl(`/residences/${h.slug}`),
      name: h.name,
    })),
  };
}

export function hostelJsonLd(h: Hostel) {
  const g = genderLabel(h.gender);
  const telephone = h.phone || site.phone || (site.whatsapp ? `+${site.whatsapp}` : undefined);
  const images = h.photos.length
    ? h.photos.slice(0, 6).map((p) => absUrl(p.src))
    : h.cover
      ? [absUrl(h.cover)]
      : [absUrl("/photos/h7/05.jpg")];

  return {
    "@context": "https://schema.org",
    "@type": "Hostel",
    "@id": absUrl(`/residences/${h.slug}#residence`),
    name: h.name,
    description: `${h.name}${g ? ` (${g}' hostel)` : ""} in ${h.area}. ${h.line}`,
    url: absUrl(`/residences/${h.slug}`),
    image: images,
    hasMap: h.mapUrl,
    ...(telephone ? { telephone } : {}),
    address: postalAddress(h),
    ...(h.geo
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: h.geo.lat,
            longitude: h.geo.lng,
          },
        }
      : {}),
    ...(h.amenities.length
      ? {
          amenityFeature: h.amenities.map((a) => ({
            "@type": "LocationFeatureSpecification",
            name: a,
            value: true,
          })),
        }
      : {}),
    parentOrganization: { "@id": absUrl("/#organization") },
  };
}

export function breadcrumbJsonLd(h: Hostel) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: SITE_URL,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Residences",
        item: absUrl("/#residences"),
      },
      {
        "@type": "ListItem",
        position: 3,
        name: h.name,
        item: absUrl(`/residences/${h.slug}`),
      },
    ],
  };
}
