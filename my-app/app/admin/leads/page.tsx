import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { getHostel, roomInfo } from "@/lib/hostels";
import { setStatus } from "./actions";

export const metadata: Metadata = { title: "Enquiries", robots: { index: false, follow: false } };

const STATUSES = ["NEW", "CONTACTED", "VISIT_BOOKED", "ADMITTED", "CLOSED"] as const;
const STATUS_LABEL: Record<(typeof STATUSES)[number], string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  VISIT_BOOKED: "Visit booked",
  ADMITTED: "Admitted",
  CLOSED: "Closed",
};

const when = (d: Date) =>
  d.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

const daysAgo = (n: number) => new Date(Date.now() - n * 864e5);

export default function LeadsPage() {
  return (
    <section className="mx-auto max-w-[1440px] px-4 pb-24 pt-28 md:px-10 md:pt-36">
      <p className="eyebrow text-ink-3">Admin</p>
      <h1 className="h2 mt-3">
        Enquiries <span className="serif-i">from the website.</span>
      </h1>
      <Suspense fallback={<p className="mt-12 text-ink-3">Loading…</p>}>
        <Leads />
      </Suspense>
    </section>
  );
}

async function Leads() {
  await connection();
  const since = daysAgo(7);
  const [leads, chats7d, flagged7d] = await Promise.all([
    db().lead.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        session: {
          select: {
            messages: { orderBy: { createdAt: "asc" }, select: { id: true, role: true, content: true, flagged: true, createdAt: true } },
          },
        },
      },
    }),
    db().chatSession.count({ where: { createdAt: { gte: since } } }),
    db().chatMessage.count({ where: { createdAt: { gte: since }, role: "USER", flagged: true } }),
  ]);

  const withPhone = leads.filter((l) => l.phone).length;

  return (
    <>
      <dl className="mt-12 grid grid-cols-2 border-y border-line md:grid-cols-4">
        {[
          [leads.length, "Leads (all time)"],
          [withPhone, "With a phone number"],
          [chats7d, "Chats, last 7 days"],
          [flagged7d, "Blocked messages, 7 days"],
        ].map(([n, label], i) => (
          <div key={label} className={`py-6 ${i ? "md:border-l md:border-line md:pl-6" : ""} ${i % 2 ? "border-l border-line pl-5" : ""}`}>
            <dt className="font-serif text-5xl tabular-nums">{n}</dt>
            <dd className="mt-1 text-[0.88rem] text-ink-2">{label}</dd>
          </div>
        ))}
      </dl>

      {leads.length === 0 ? (
        <p className="mt-16 max-w-md text-ink-2">
          No enquiries yet. They appear here as soon as a visitor shares details in the chat or requests a callback.
        </p>
      ) : (
        <ul className="mt-12 border-t border-ink">
          {leads.map((l) => (
            <li key={l.id} className="grid gap-6 border-b border-line py-7 md:grid-cols-12">
              <div className="md:col-span-4">
                <p className="eyebrow text-ink-3">
                  {when(l.createdAt)} · {l.source === "CHAT" ? "Chat" : "Callback form"}
                </p>
                <p className="mt-2 font-serif text-[1.9rem] leading-tight">{l.name ?? "Unnamed visitor"}</p>
                {l.phone ? (
                  <a href={`tel:${l.phone}`} className="link-u mt-1 inline-block font-mono text-[0.95rem]">
                    {l.phone}
                  </a>
                ) : (
                  <p className="mt-1 text-[0.9rem] text-ink-3">No number yet</p>
                )}
                {l.email && <p className="text-[0.9rem] text-ink-2">{l.email}</p>}
                <form action={setStatus} className="mt-4 flex items-center gap-2">
                  <input type="hidden" name="id" value={l.id} />
                  <select
                    name="status"
                    defaultValue={l.status}
                    className="rounded-full border border-line bg-paper px-3 py-1.5 text-[0.85rem] outline-none focus:border-ink"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABEL[s]}
                      </option>
                    ))}
                  </select>
                  <button className="rounded-full bg-ink px-3.5 py-1.5 text-[0.82rem] text-paper hover:bg-ink-2">Save</button>
                </form>
              </div>

              <div className="md:col-span-8">
                {l.summary && <p className="text-[1.05rem] leading-relaxed">{l.summary}</p>}
                {l.note && <p className="mt-2 text-[0.95rem] text-ink-2">Note: {l.note}</p>}
                <dl className="mt-4 flex flex-wrap gap-2">
                  {[
                    l.askingAs && `Asking as: ${l.askingAs}`,
                    l.studentGender && (l.studentGender === "girls" ? "Girl student" : "Boy student"),
                    l.roomType && `${roomInfo[l.roomType as keyof typeof roomInfo]?.title ?? l.roomType} room`,
                    l.coaching && `Coaching: ${l.coaching}`,
                    l.moveIn && `Move-in: ${l.moveIn}`,
                    ...l.residences.map((s) => getHostel(s)?.name ?? s),
                  ]
                    .filter(Boolean)
                    .map((t) => (
                      <span key={t as string} className="rounded-full border border-line px-3 py-1 text-[0.82rem] text-ink-2">
                        {t}
                      </span>
                    ))}
                </dl>
                {l.session && l.session.messages.length > 0 && (
                  <details className="group mt-5">
                    <summary className="eyebrow cursor-pointer list-none text-ink-2 hover:text-ink">
                      <span className="group-open:hidden">Show conversation ({l.session.messages.length}) ↓</span>
                      <span className="hidden group-open:inline">Hide conversation ↑</span>
                    </summary>
                    <ol className="mt-4 space-y-3 border-l border-line pl-4">
                      {l.session.messages.map((m) => (
                        <li key={m.id} className={`text-[0.92rem] leading-relaxed ${m.role === "USER" ? "text-ink" : "text-ink-2"}`}>
                          <span className="eyebrow mr-2 text-[0.6rem] text-ink-3">
                            {m.role === "USER" ? "Visitor" : "Desk"}
                            {m.flagged ? " · blocked" : ""}
                          </span>
                          <span className="whitespace-pre-wrap">{m.content}</span>
                        </li>
                      ))}
                    </ol>
                  </details>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
