import { genderLabel, hostels, site, type Hostel } from "@/lib/hostels";

/**
 * One place for everything search engines read. Set NEXT_PUBLIC_SITE_URL in
 * Vercel to the exact live domain (with https and www if you use it) so every
 * canonical link, sitemap entry and Google snippet points at the same address.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.gurukriparesidency.com").replace(/\/$/, "");

export const abs = (path = "/") => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

export const HOME_TITLE = "Hostel in Kota near Allen | Boys & Girls Hostel with Mess | Gurukripa";
export const HOME_DESCRIPTION = `Gurukripa Hostel runs ${hostels.length} residences in Kota for boys and girls preparing for JEE & NEET — single, 2 and 3 seater rooms, in-house mess, study halls and AC rooms. Book a visit on WhatsApp.`;

/** Searches that bring admissions. Google ignores the keywords tag; Bing and others still read it. */
export const KEYWORDS = [
  "hostel in Kota",
  "hostel near Allen Kota",
  "boys hostel in Kota",
  "girls hostel in Kota",
  "Kota hostel for JEE students",
  "Kota hostel for NEET students",
  "hostel with mess in Kota",
  "AC hostel in Kota",
  "single seater hostel Kota",
  "hostel in Jawahar Nagar Kota",
  "hostel in Parijat Kota",
  "PG in Kota for students",
  "Gurukripa Hostel Kota",
  "Gurukripa Residency",
];

const where = (h: Hostel) => (h.local.locality ? `${h.local.locality}, Kota` : "Kota");
const kind = (h: Hostel) => {
  const g = genderLabel(h.gender);
  return g ? `${g} Hostel` : "Hostel";
};

/** e.g. "Boys Hostel in Jawahar Nagar, Kota" — shown on the page so the text matches the title. */
export const residenceHeadline = (h: Hostel) => `${kind(h)} in ${where(h)}`;

/** e.g. "Boys Hostel in Jawahar Nagar, Kota near Allen | Gurukripa Boys' Residency". */
export function residenceTitle(h: Hostel) {
  const near = h.local.allen ? " near Allen" : "";
  return `${kind(h)} in ${where(h)}${near} | ${h.name}`;
}

export function residenceDescription(h: Hostel) {
  const bits = [
    `${h.name} — ${kind(h).toLowerCase()} in ${where(h)}${h.local.allen ? `, ${h.local.allen.metres} m from Allen ${h.local.allen.building}` : ""}.`,
    h.line,
    h.amenities.length ? `${h.amenities.slice(0, 3).join(", ")}.` : "",
    h.local.fees ? `Fees: ${h.local.fees}.` : "",
    "Photos, map and visits on WhatsApp.",
  ];
  return bits.filter(Boolean).join(" ").slice(0, 300);
}

/* ------------------------------ JSON-LD ------------------------------ */

const ORG_ID = `${SITE_URL}/#organization`;

function contactPoints(h?: Hostel) {
  const tel = h?.local.phone || site.phone || (site.whatsapp ? `+${site.whatsapp}` : undefined);
  return tel ? { telephone: tel } : {};
}

export function organizationLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORG_ID,
        name: site.name,
        alternateName: ["Gurukripa Residency", "Gurukripa Hostels Kota"],
        url: abs("/"),
        logo: abs("/icon.png"),
        image: abs("/photos/h7/05.jpg"),
        description: HOME_DESCRIPTION,
        areaServed: { "@type": "City", name: "Kota", containedInPlace: "Rajasthan, India" },
        address: { "@type": "PostalAddress", addressLocality: "Kota", addressRegion: "Rajasthan", addressCountry: "IN" },
        ...contactPoints(),
        ...(site.email ? { email: site.email } : {}),
        sameAs: hostels.map((h) => h.mapUrl),
        subOrganization: hostels.map((h) => ({ "@id": `${abs(`/residences/${h.slug}`)}#hostel` })),
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: abs("/"),
        name: site.name,
        inLanguage: "en-IN",
        publisher: { "@id": ORG_ID },
      },
    ],
  };
}

/** Schema.org "Hostel" (a LodgingBusiness) for one building, plus its breadcrumb. */
export function residenceLd(h: Hostel) {
  const url = abs(`/residences/${h.slug}`);
  // No aggregateRating: Google treats a business marking up its own reviews as
  // "self-serving" and can penalise it. Stars come from the Google Business Profile.

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Hostel",
        "@id": `${url}#hostel`,
        name: h.name,
        ...(h.local.aka?.length ? { alternateName: h.local.aka } : {}),
        url,
        description: residenceDescription(h),
        image: h.photos.length ? h.photos.slice(0, 6).map((p) => abs(p.src)) : [abs("/photos/h7/05.jpg")],
        parentOrganization: { "@id": ORG_ID },
        hasMap: h.mapUrl,
        ...contactPoints(h),
        address: {
          "@type": "PostalAddress",
          ...(h.local.street ? { streetAddress: h.local.street } : {}),
          addressLocality: "Kota",
          addressRegion: "Rajasthan",
          ...(h.local.pin ? { postalCode: h.local.pin } : {}),
          addressCountry: "IN",
        },
        ...(h.local.geo
          ? { geo: { "@type": "GeoCoordinates", latitude: h.local.geo.lat, longitude: h.local.geo.lng } }
          : {}),
        ...(h.gender ? { audience: { "@type": "PeopleAudience", suggestedGender: h.gender === "girls" ? "female" : "male" } } : {}),
        amenityFeature: h.amenities.map((a) => ({ "@type": "LocationFeatureSpecification", name: a, value: true })),
        ...(h.local.fees ? { priceRange: h.local.fees } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Hostels in Kota", item: abs("/") },
          { "@type": "ListItem", position: 2, name: h.name, item: url },
        ],
      },
    ],
  };
}

export function faqLd(faqs: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

/** Safe <script type="application/ld+json"> payload: `<` is escaped so no text can close the tag. */
export const ldJson = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });
