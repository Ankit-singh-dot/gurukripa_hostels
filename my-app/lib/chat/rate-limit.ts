import "server-only";
import { db } from "@/lib/db";

export type Limit = { key: string; max: number; windowSec: number };
export type LimitResult = { ok: true } | { ok: false; retryAfterSec: number; key: string };

/**
 * Burst guard kept in process memory — rejects rapid-fire requests before
 * they cost a database round-trip. Per-instance only; the DB limits below
 * are the ones that hold across instances.
 */
const lastSeen = new Map<string, number>();
export function tooFast(key: string, minGapMs: number): boolean {
  const now = Date.now();
  const prev = lastSeen.get(key) ?? 0;
  if (now - prev < minGapMs) return true;
  lastSeen.set(key, now);
  if (lastSeen.size > 5000) {
    for (const [k, t] of lastSeen) if (now - t > 60_000) lastSeen.delete(k);
  }
  return false;
}

/**
 * Fixed-window counter in Postgres. One atomic upsert per limit, so it works
 * the same on one server or fifty serverless instances.
 */
async function hit({ key, max, windowSec }: Limit): Promise<LimitResult> {
  const rows = await db().$queryRaw<{ count: number; windowStart: Date }[]>`
    INSERT INTO "RateLimit" ("key", "count", "windowStart")
    VALUES (${key}, 1, now())
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."windowStart" < now() - (${windowSec}::int * interval '1 second')
                     THEN 1 ELSE "RateLimit"."count" + 1 END,
      "windowStart" = CASE WHEN "RateLimit"."windowStart" < now() - (${windowSec}::int * interval '1 second')
                     THEN now() ELSE "RateLimit"."windowStart" END
    RETURNING "count", "windowStart"`;
  const { count, windowStart } = rows[0];
  if (count <= max) return { ok: true };
  const retryAfterSec = Math.max(1, Math.ceil((windowStart.getTime() + windowSec * 1000 - Date.now()) / 1000));
  return { ok: false, retryAfterSec, key };
}

/** Checks every limit; the first one exceeded wins. */
export async function checkLimits(limits: Limit[]): Promise<LimitResult> {
  maybeSweep();
  for (const l of limits) {
    const r = await hit(l);
    if (!r.ok) return r;
  }
  return { ok: true };
}

/** Occasionally drop expired counters so the table stays small. */
function maybeSweep() {
  if (Math.random() > 0.01) return;
  db()
    .$executeRaw`DELETE FROM "RateLimit" WHERE "windowStart" < now() - interval '2 days'`
    .catch(() => {});
}

const env = (name: string, fallback: number) => {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

/** Limits for one chat message. Tunable via env without a deploy of code. */
export function chatLimits(ipHash: string, sessionId: string): Limit[] {
  return [
    { key: `chat:ip:min:${ipHash}`, max: env("RL_CHAT_PER_MIN", 8), windowSec: 60 },
    { key: `chat:ip:hour:${ipHash}`, max: env("RL_CHAT_PER_HOUR", 60), windowSec: 3600 },
    { key: `chat:session:day:${sessionId}`, max: env("RL_CHAT_PER_SESSION_DAY", 80), windowSec: 86400 },
    // Hard ceiling on model spend across the whole site.
    { key: `chat:global:day`, max: env("RL_CHAT_GLOBAL_DAY", 3000), windowSec: 86400 },
  ];
}

export function leadLimits(ipHash: string): Limit[] {
  return [
    { key: `lead:ip:hour:${ipHash}`, max: env("RL_LEAD_PER_HOUR", 5), windowSec: 3600 },
    { key: `lead:ip:day:${ipHash}`, max: env("RL_LEAD_PER_DAY", 12), windowSec: 86400 },
  ];
}

/** New sessions per IP — stops someone minting cookies to dodge per-session limits. */
export function sessionLimits(ipHash: string): Limit[] {
  return [{ key: `session:ip:hour:${ipHash}`, max: env("RL_SESSIONS_PER_HOUR", 6), windowSec: 3600 }];
}
