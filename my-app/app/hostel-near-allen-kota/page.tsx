import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ContactActions } from "@/components/contact-actions";
import { genderLabel, hostels, roomInfo, waHref } from "@/lib/hostels";
import { abs, faqLd, ldJson, residenceHeadline } from "@/lib/seo";

const PATH = "/hostel-near-allen-kota";
const TITLE = "Hostel near Allen Kota 2026 | Boys & Girls Hostel with Mess | Gurukripa";
const DESCRIPTION = `Looking for a hostel near Allen in Kota? Gurukripa has ${hostels.length} boys' and girls' residences with single, 2 & 3 seater rooms, in-house mess and study halls. Tell us your Allen campus — we'll match the closest one.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "hostel near Allen Kota",
    "Allen hostel Kota",
    "boys hostel near Allen Kota",
    "girls hostel near Allen Kota",
    "hostel near Allen Samyak",
    "hostel near Allen Sangyan",
    "hostel near Allen Supath",
    "hostel near Allen Satyarth",
    "hostel near Allen Sankalp",
    "hostel near Allen Samarth",
  ],
  alternates: { canonical: PATH },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: PATH,
    siteName: "Gurukripa Hostel",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/photos/h1/03.jpg", alt: "Gurukripa Girls' Residency, Kota" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/photos/h1/03.jpg"] },
};

/** Allen's Kota campuses that students search for. Names only — no distance claims until measured. */
const CAMPUSES = ["Sankalp", "Samyak", "Sangyan", "Supath", "Satyarth", "Samarth", "Sakaar", "Safalya", "Sabal", "Kohinoor"];

const girls = hostels.filter((h) => h.gender === "girls");
const boys = hostels.filter((h) => h.gender === "boys");
const other = hostels.filter((h) => !h.gender);

const faqs = [
  {
    q: "Which Gurukripa hostel is nearest to my Allen campus?",
    a: "Allen has many campuses across Kota, so the closest residence depends on the one you're allotted. Message us your campus name on WhatsApp and we'll tell you which Gurukripa residence is nearest and how you'll get to class.",
  },
  {
    q: "Do you have both boys' and girls' hostels near Allen?",
    a: `Yes. We run ${girls.length} girls' residences and ${boys.length} boys' residences in Kota, in separate buildings.`,
  },
  {
    q: "Is food included for Allen students?",
    a: "Our residences have in-house messes — meals are cooked in our own kitchens, with breakfast before class and a hot dinner after the last test series. Ask the warden for the current menu and timings.",
  },
  {
    q: "What rooms are available?",
    a: `${Object.values(roomInfo)
      .map((r) => `${r.title} (${r.seats})`)
      .join(", ")} rooms, each with its own study desk, chair and wardrobe. AC rooms are available at select residences.`,
  },
  {
    q: "What are the fees for a hostel near Allen Kota?",
    a: "Fees depend on the residence and room type. Message us on WhatsApp and we'll share current fees, the deposit and what's included — no brokerage.",
  },
  {
    q: "Can we visit before admission?",
    a: "Yes. Parents and students are welcome to see the rooms, eat a meal in the mess and meet the warden before deciding. Book a visit on WhatsApp.",
  },
];

function Group({ title, list }: { title: string; list: typeof hostels }) {
  if (!list.length) return null;
  return (
    <div className="mt-14">
      <h3 className="eyebrow text-ink-3">{title}</h3>
      <ul className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((h) => (
          <li key={h.slug}>
            <Link href={`/residences/${h.slug}`} className="group block">
              <div className="photo relative aspect-[4/3] bg-paper-2">
                {h.cover && (
                  <Image
                    src={h.cover}
                    alt={`${h.name} — ${residenceHeadline(h)}`}
                    fill
                    sizes="(min-width:1024px) 30vw, (min-width:640px) 45vw, 100vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                )}
              </div>
              <h4 className="mt-4 font-serif text-2xl leading-tight group-hover:text-ink-2">{h.name}</h4>
              <p className="eyebrow mt-2 text-ink-3">
                {[genderLabel(h.gender), h.area].filter(Boolean).join(" · ")}
              </p>
              <p className="mt-2 text-[0.95rem] text-ink-2">
                {h.local.allen
                  ? `${h.local.allen.metres} m from Allen ${h.local.allen.building}. `
                  : ""}
                {h.line}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function HostelNearAllen() {
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Hostels in Kota", item: abs("/") },
      { "@type": "ListItem", position: 2, name: "Hostel near Allen Kota", item: abs(PATH) },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(faqLd(faqs))} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(breadcrumb)} />

      <section className="mx-auto max-w-[1440px] px-4 pt-28 md:px-10 md:pt-36">
        <nav className="eyebrow flex items-center gap-2 text-ink-3">
          <Link href="/" className="link-u hover:text-ink">
            Hostels in Kota
          </Link>
          <span>/</span>
          <span className="text-ink">Near Allen</span>
        </nav>
        <h1 className="mt-8 max-w-5xl font-serif text-[clamp(2.5rem,6vw,6rem)] leading-[0.98] tracking-[-0.02em]">
          Hostel near Allen, Kota — <span className="serif-i">boys &amp; girls, with mess.</span>
        </h1>
        <p className="lede mt-8 max-w-2xl">
          Gurukripa runs {hostels.length} residences in Kota for students at Allen and Kota&rsquo;s other coaching
          institutes. Single, two-seater and three-seater rooms, home-style food from our own kitchens, study desks in
          every room and quiet study halls — with separate buildings for girls and boys.
        </p>
        <div className="mt-10">
          <ContactActions message="Hi, I'm joining Allen Kota. Which Gurukripa hostel is closest to my campus?" />
        </div>
      </section>

      {/* Allen campuses */}
      <section className="mx-auto max-w-[1440px] px-4 py-20 md:px-10 md:py-28">
        <div className="border-t border-ink pt-8">
          <h2 className="h2">
            Which Allen campus <span className="serif-i">are you joining?</span>
          </h2>
          <p className="mt-6 max-w-2xl text-[1.02rem] leading-relaxed text-ink-2">
            Allen has many campuses across Kota, and the best hostel is the one closest to yours. Tap your campus and
            we&rsquo;ll tell you which Gurukripa residence is nearest.
          </p>
          <ul className="mt-10 flex flex-wrap gap-2.5">
            {CAMPUSES.map((c) => {
              const href = waHref(`Hi, I'm joining Allen ${c}, Kota. Which Gurukripa hostel is closest?`);
              return (
                <li key={c}>
                  <a
                    href={href ?? "#"}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex rounded-full border border-line px-4 py-2.5 text-[0.95rem] transition-colors hover:border-ink hover:bg-ink hover:text-paper"
                  >
                    Hostel near Allen {c}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Residences */}
      <section className="mx-auto max-w-[1440px] px-4 pb-20 md:px-10 md:pb-28">
        <div className="border-t border-ink pt-8">
          <h2 className="h2">
            Our hostels <span className="serif-i">in Kota.</span>
          </h2>
          <Group title={`Girls' hostels near Allen — ${girls.length} residences`} list={girls} />
          <Group title={`Boys' hostels near Allen — ${boys.length} residences`} list={boys} />
          <Group title="More residences" list={other} />
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-paper-2">
        <div className="mx-auto max-w-[1440px] px-4 py-20 md:px-10 md:py-28">
          <h2 className="h2">
            Hostel near Allen — <span className="serif-i">questions parents ask.</span>
          </h2>
          <div className="mt-10 border-b border-line">
            {faqs.map((f) => (
              <details key={f.q} className="group border-t border-line py-5">
                <summary className="flex cursor-pointer list-none items-baseline justify-between gap-6 font-serif text-[1.35rem] leading-snug md:text-[1.5rem]">
                  <h3>{f.q}</h3>
                  <span className="shrink-0 text-ink-3 transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-3xl text-[1.02rem] leading-relaxed text-ink-2">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
