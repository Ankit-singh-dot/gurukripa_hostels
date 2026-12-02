import { after } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { site } from "@/lib/hostels";
import { callbackPolicy, detectLanguage, reply } from "@/lib/chat/assistant";
import { GroqError } from "@/lib/chat/groq";
import {
  GUARD_THRESHOLD,
  MAX_MESSAGE_CHARS,
  SCOPE_REPLY,
  heuristicFlag,
  injectionScore,
  replyLeaks,
  sanitize,
} from "@/lib/chat/guard";
import { findPhone, updateLeadFromChat } from "@/lib/chat/lead";
import { chatLimits, checkLimits, tooFast } from "@/lib/chat/rate-limit";
import { clientIp, hashIp, readJson, sameOrigin } from "@/lib/chat/request";
import { currentSession, getOrCreateSession } from "@/lib/chat/session";

const Body = z.object({
  message: z.string().max(4000),
  path: z.string().max(200).optional(),
});

const HISTORY_TURNS = 12;
const STRIKES_BEFORE_BLOCK = 3;

const json = (data: unknown, status = 200, headers?: HeadersInit) => Response.json(data, { status, headers });
const fail = (status: number, error: string, headers?: HeadersInit) => json({ error }, status, headers);

/** Conversation so far, for restoring the widget after a reload. */
export async function GET() {
  const session = await currentSession().catch(() => null);
  if (!session) return json({ messages: [], hasPhone: false });
  const [messages, lead] = await Promise.all([
    db().chatMessage.findMany({
      where: { sessionId: session.id },
      orderBy: { createdAt: "asc" },
      take: 60,
      select: { id: true, role: true, content: true },
    }),
    db().lead.findUnique({ where: { sessionId: session.id }, select: { phone: true } }),
  ]);
  return json({
    messages: messages.map((m) => ({ id: m.id, role: m.role === "USER" ? "user" : "assistant", content: m.content })),
    hasPhone: Boolean(lead?.phone),
  });
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "Forbidden");

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await readJson(req));
  } catch {
    return fail(400, "That message couldn't be read.");
  }

  const text = sanitize(body.message);
  if (!text) return fail(400, "Type a question first.");
  if (text.length > MAX_MESSAGE_CHARS)
    return fail(400, `Please keep it under ${MAX_MESSAGE_CHARS} characters.`);

  const ipHash = hashIp(clientIp(req));
  if (tooFast(ipHash, 1200)) return fail(429, "One moment — you're sending messages very quickly.", { "Retry-After": "2" });

  try {
    const { session, limited } = await getOrCreateSession({
      ipHash,
      userAgent: req.headers.get("user-agent"),
      path: body.path ?? null,
    });
    if (!session) {
      return fail(429, "Too many new chats from this network. Please try again later.", {
        "Retry-After": String(limited?.ok === false ? limited.retryAfterSec : 3600),
      });
    }

    if (session.blocked) {
      return json({ reply: `This chat is closed. For anything about the hostel, message us on WhatsApp: https://wa.me/${site.whatsapp}`, askCallback: false });
    }

    const limit = await checkLimits(chatLimits(ipHash, session.id));
    if (!limit.ok) {
      const mins = Math.ceil(limit.retryAfterSec / 60);
      return fail(
        429,
        `You've reached the chat limit for now — try again in ${mins} minute${mins === 1 ? "" : "s"}, or WhatsApp us.`,
        { "Retry-After": String(limit.retryAfterSec) },
      );
    }

    // ── Guard: regex first (free), then the Prompt Guard classifier ──
    const heuristic = heuristicFlag(text);
    const [score, history, lead] = await Promise.all([
      heuristic ? Promise.resolve(null) : injectionScore(text),
      db().chatMessage.findMany({
        where: { sessionId: session.id, flagged: false },
        orderBy: { createdAt: "desc" },
        take: HISTORY_TURNS,
        select: { role: true, content: true },
      }),
      db().lead.findUnique({ where: { sessionId: session.id }, select: { phone: true, name: true } }),
    ]);
    const flagReason = heuristic ?? (score !== null && score >= GUARD_THRESHOLD ? "prompt-guard" : null);

    if (flagReason) {
      const strikes = await db().chatMessage.count({ where: { sessionId: session.id, role: "USER", flagged: true } });
      await db().$transaction([
        db().chatMessage.create({
          data: { sessionId: session.id, role: "USER", content: text, flagged: true, flagReason, injectionScore: score },
        }),
        db().chatMessage.create({ data: { sessionId: session.id, role: "ASSISTANT", content: SCOPE_REPLY, flagged: true } }),
        db().chatSession.update({
          where: { id: session.id },
          data: { messageCount: { increment: 1 }, blocked: strikes + 1 >= STRIKES_BEFORE_BLOCK },
        }),
      ]);
      return json({ reply: SCOPE_REPLY, askCallback: false });
    }

    // ── Model ──
    const started = Date.now();
    const turns = history.reverse().map((m) => ({
      role: m.role === "USER" ? ("user" as const) : ("assistant" as const),
      content: m.content,
    }));
    const out = await reply(turns, text, {
      name: lead?.name ?? null,
      turn: session.messageCount + 1,
      callback: callbackPolicy(turns, text, Boolean(lead?.phone || findPhone(text))),
      lang: detectLanguage(text),
    });
    const leaked = !out.text || replyLeaks(out.text);
    const answer = leaked ? SCOPE_REPLY : out.text;

    await db().$transaction([
      db().chatMessage.create({ data: { sessionId: session.id, role: "USER", content: text, injectionScore: score } }),
      db().chatMessage.create({
        data: {
          sessionId: session.id,
          role: "ASSISTANT",
          content: answer,
          model: out.model,
          latencyMs: Date.now() - started,
          flagged: leaked,
          flagReason: leaked ? "output-leak" : null,
        },
      }),
      db().chatSession.update({ where: { id: session.id }, data: { messageCount: { increment: 1 } } }),
    ]);

    // Pull name / number / interests out of the conversation without making the visitor wait.
    after(() => updateLeadFromChat(session.id).catch((e) => console.error("[lead-extract]", e)));

    return json({ reply: answer, askCallback: out.askCallback && !leaked });
  } catch (e) {
    console.error("[chat]", e);
    const busy = e instanceof GroqError || (e instanceof Error && e.name === "TimeoutError");
    return fail(
      busy ? 503 : 500,
      `${busy ? "The desk is busy right now." : "Something went wrong on our side."} You can reach us on WhatsApp: https://wa.me/${site.whatsapp}`,
    );
  }
}
