import { z } from "zod";
import { db } from "@/lib/db";
import { site } from "@/lib/hostels";
import { normalizePhone } from "@/lib/chat/lead";
import { sanitize } from "@/lib/chat/guard";
import { checkLimits, leadLimits } from "@/lib/chat/rate-limit";
import { clientIp, hashIp, readJson, sameOrigin } from "@/lib/chat/request";
import { currentSession } from "@/lib/chat/session";

const Body = z.object({
  name: z.string().max(80),
  phone: z.string().max(20),
  note: z.string().max(400).optional(),
  /** Honeypot — real visitors never see or fill this field. */
  company: z.string().max(200).optional(),
});

const fail = (status: number, error: string, headers?: HeadersInit) => Response.json({ error }, { status, headers });

/** "Request a callback" — the structured way to leave a name and number. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "Forbidden");

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await readJson(req, 2048));
  } catch {
    return fail(400, "Please check the form and try again.");
  }

  // Bots fill every field. Pretend it worked.
  if (body.company) return Response.json({ ok: true });

  const name = sanitize(body.name).slice(0, 60);
  const phone = normalizePhone(body.phone);
  const note = body.note ? sanitize(body.note).slice(0, 400) : null;
  if (name.length < 2) return fail(400, "Please add a name.");
  if (!phone) return fail(400, "Please enter a 10-digit Indian mobile number.");

  try {
    const limit = await checkLimits(leadLimits(hashIp(clientIp(req))));
    if (!limit.ok) return fail(429, "We've already got your request — the warden will call soon.", { "Retry-After": String(limit.retryAfterSec) });

    const session = await currentSession();
    if (session) {
      await db().lead.upsert({
        where: { sessionId: session.id },
        create: { sessionId: session.id, source: "CALLBACK_FORM", name, phone, note },
        update: { name, phone, ...(note ? { note } : {}) },
      });
    } else {
      await db().lead.create({ data: { source: "CALLBACK_FORM", name, phone, note } });
    }
    return Response.json({ ok: true });
  } catch (e) {
    console.error("[lead]", e);
    return fail(500, `Couldn't save that just now. Please WhatsApp us instead: https://wa.me/${site.whatsapp}`);
  }
}
