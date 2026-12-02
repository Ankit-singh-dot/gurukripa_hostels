import "server-only";
import { genderLabel, hostels, roomInfo, site } from "@/lib/hostels";
import { care, careNote, included, life, mess, messIntro, promise, visitIntro } from "@/lib/home-content";

/**
 * Everything the assistant is allowed to know, generated from the same data
 * the website renders. If it isn't on the site, it isn't in here.
 */
function build(): string {
  const residences = hostels
    .map((h, i) => {
      const lines = [
        `### ${String(i + 1).padStart(2, "0")}. ${h.name}  [id: ${h.slug}]`,
        `- For: ${genderLabel(h.gender) ?? "not stated on the website — never call it a girls' or boys' residence"}`,
        `- Area: ${h.area}`,
        `- About: ${h.line}`,
        `- Room formats: ${h.rooms.length ? h.rooms.map((r) => roomInfo[r].title).join(", ") : "not listed on the website yet"}`,
        `- Facilities listed: ${h.amenities.length ? h.amenities.join("; ") : "none listed yet"}`,
        `- Page on this website (photos & details): /residences/${h.slug}`,
        `- Google Maps: ${h.mapUrl}`,
      ];
      return lines.join("\n");
    })
    .join("\n\n");

  const rooms = (Object.keys(roomInfo) as (keyof typeof roomInfo)[])
    .map((r) => `- ${roomInfo[r].title} (${roomInfo[r].seats}): ${roomInfo[r].blurb}`)
    .join("\n");

  const contact = [
    site.whatsapp ? `- WhatsApp: +${site.whatsapp} (https://wa.me/${site.whatsapp})` : null,
    site.phone ? `- Phone: ${site.phone}` : "- Phone: not listed on the website; use WhatsApp",
    site.email ? `- Email: ${site.email}` : null,
    `- City: ${site.city}`,
  ]
    .filter(Boolean)
    .join("\n");

  return `# ${site.name} — ${site.city}

## Who we are
${hostels.length} residences in Kota for students (mostly coaching students), ${hostels.filter((h) => h.gender === "girls").length} of them dedicated girls' houses and ${hostels.filter((h) => h.gender === "boys").length} boys' houses. Tagline: "Kota is for hard work. Home is for everything else."
Our promise: ${promise}

## Residences
${residences}

## Room formats
${rooms}
Every room includes: ${included.join("; ")}.

## The mess
${messIntro}
Dining halls / kitchens pictured on the site: ${mess.map((m) => `${m.title} (${m.where})`).join("; ")}.

## Life inside
${life.map((l) => `- ${l.title}: ${l.text}`).join("\n")}

## Safety & care
${care.map((c) => `- ${c.title}: ${c.text}`).join("\n")}
${careNote}

## Visiting
${visitIntro}
Visits are arranged over WhatsApp. Each residence has its Google Maps link above.

## Contact
${contact}

## Not on the website (do not guess these)
Fees and rent, deposits, current availability/vacancies, mess menu and timings, curfew/in-time rules, distance to specific coaching institutes, Wi-Fi, laundry, admission documents, refund policy. For any of these, the warden shares current details directly.`;
}

export const knowledge = build();
