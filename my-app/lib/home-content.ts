import { hostels, roomInfo, site } from "./hostels";

/**
 * Homepage copy. Shared by app/page.tsx and the chat assistant's knowledge
 * base (lib/knowledge.ts) — edit it here and both stay in sync.
 */

export const promise =
  "Moving to Kota at sixteen is a big step. We keep the rest simple — a clean room, a warm meal, a quiet desk, and people downstairs who notice when you haven't come down for dinner.";

export const messIntro =
  "Meals are cooked in our own kitchens and served in bright, clean dining halls — breakfast before class, a hot dinner after the last test series.";

export const visitIntro =
  "Walk the rooms, eat a meal in the mess, meet the warden. Bring your parents — we'd rather you choose with your own eyes.";

export const careNote = "Facilities vary by building — each residence lists exactly what that address offers.";

export const mess = [
  { src: "/photos/h1/02.jpg", title: "The dining hall", where: "Girls' Residency" },
  { src: "/photos/h6/30.jpg", title: "Our own kitchen", where: "Khalsa Residency" },
  { src: "/photos/h4/06.jpg", title: "Bright & clean", where: "Parijat" },
  { src: "/photos/h5/03.jpg", title: "Served hot", where: "Krishna Kunj" },
  { src: "/photos/h6/02.jpg", title: "Room for everyone", where: "Khalsa Residency" },
];

export const life = [
  {
    src: "/photos/h7/03.jpg",
    title: "The rooftop garden",
    text: "Cane chairs, hand-painted rangoli and more plants than anyone has counted.",
    aspect: "aspect-[4/5]",
  },
  {
    src: "/photos/h4/10.jpg",
    title: "In-house libraries",
    text: "Partitioned cubicles and long quiet hours, away from a shared room.",
    aspect: "aspect-[4/3]",
  },
  {
    src: "/photos/h1/10.jpg",
    title: "A desk by the window",
    text: "Every seat comes with its own desk, chair and shelf — daylight included.",
    aspect: "aspect-square",
  },
];

export const included = [
  "Bed with mattress & linen",
  "Personal study desk and chair",
  "Wardrobe and shelving",
  "Fan & lighting; AC at select residences",
];

export const care = [
  {
    title: "Biometric entry",
    text: "In-and-out times are logged, so the warden always knows who is home.",
    src: "/photos/h5/02.jpg",
  },
  {
    title: "Staffed front desk",
    text: "A warden's office on the ground floor, open through the day.",
    src: "/photos/h6/24.jpg",
  },
  {
    title: "Lifts & wide stairwells",
    text: "In our taller buildings — no hauling suitcases up six floors.",
    src: "/photos/h6/28.jpg",
  },
  {
    title: "Power backup",
    text: "Generators on site, so a summer outage never stops a study night.",
    src: "/photos/h6/13.jpg",
  },
  {
    title: "RO drinking water",
    text: "Purified, chilled drinking water at the water station.",
    src: "/photos/h6/23.jpg",
  },
  {
    title: "SAIS registered",
    text: "Listed on Kota's Student Accommodation Information System.",
    src: "/photos/h5/15.jpg",
  },
];

/* ------------------------------------------------------------------ */
/*  FAQ — shown on the homepage and sent to Google as FAQ data.        */
/*  Every answer must be true today. Fees / distances come from       */
/*  `local` in lib/hostels.ts and appear here once filled in.         */
/* ------------------------------------------------------------------ */

const names = (g: "girls" | "boys") =>
  hostels
    .filter((h) => h.gender === g)
    .map((h) => h.name)
    .join(", ");

const nearest = hostels
  .filter((h) => h.local.allen)
  .sort((a, b) => a.local.allen!.metres - b.local.allen!.metres)[0];

const withFees = hostels.filter((h) => h.local.fees);

export const faqs: { q: string; a: string }[] = [
  {
    q: "Which Gurukripa hostel is closest to Allen Kota?",
    a: nearest
      ? `${nearest.name} is ${nearest.local.allen!.metres} m from Allen ${nearest.local.allen!.building}${nearest.local.allen!.minutes ? `, about ${nearest.local.allen!.minutes} minutes on foot` : ""}. Message us on WhatsApp with your Allen campus and we'll suggest the closest residence.`
      : `Our ${hostels.length} residences are spread across Kota's coaching areas, including Jawahar Nagar and Parijat. Tell us on WhatsApp which Allen campus (or other institute) you'll attend, and we'll suggest the residence closest to it.`,
  },
  {
    q: "Do you have separate hostels for girls and boys in Kota?",
    a: `Yes. Our girls' residences are ${names("girls")}. Our boys' residences are ${names("boys")}. Girls and boys stay in separate buildings.`,
  },
  {
    q: "What are the hostel fees?",
    a: withFees.length
      ? `${withFees.map((h) => `${h.name}: ${h.local.fees}`).join(". ")}. Message us on WhatsApp for current fees at the other residences.`
      : "Fees depend on the residence and the room format you choose. Message us on WhatsApp and the warden will share current fees, the deposit and what's included.",
  },
  {
    q: "What room types are available?",
    a: `${Object.values(roomInfo)
      .map((r) => `${r.title} (${r.seats})`)
      .join(", ")}. Every room has a bed with mattress, a personal study desk and chair, and a wardrobe. Air-conditioned rooms are available at select residences.`,
  },
  {
    q: "Is food included? Is there a mess?",
    a: `${messIntro} Ask the warden for the current menu and meal timings at your residence.`,
  },
  {
    q: "Is the hostel safe for girls?",
    a: `We run dedicated girls' residences. Depending on the building, safety includes ${care
      .slice(0, 4)
      .map((c) => c.title.toLowerCase())
      .join(", ")} and RO drinking water. Krishna Kunj is registered on Kota's Student Accommodation Information System (SAIS ID 3502). ${careNote}`,
  },
  {
    q: "Is Gurukripa a good hostel for JEE and NEET students?",
    a: "Most of our residents are students preparing at Kota's coaching institutes. Each seat has its own study desk, some residences have in-house libraries and study halls with cubicles, and the mess means no time lost on cooking.",
  },
  {
    q: "Can parents visit before booking?",
    a: `Yes. ${visitIntro} Message us on WhatsApp${site.phone ? ` or call ${site.phone}` : ""} to arrange a visit.`,
  },
];
