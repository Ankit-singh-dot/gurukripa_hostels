import "server-only";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { checkLimits, sessionLimits, type LimitResult } from "./rate-limit";
import { SESSION_COOKIE } from "./request";

const COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

/** The visitor's existing session, if their cookie points at one. */
export async function currentSession() {
  const id = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!id || id.length > 40) return null;
  return db().chatSession.findUnique({ where: { id } });
}

/**
 * Existing session, or a new one (rate-limited per IP so nobody can mint
 * fresh cookies to dodge the per-session limit).
 */
export async function getOrCreateSession(opts: { ipHash: string; userAgent: string | null; path: string | null }) {
  const existing = await currentSession();
  if (existing) return { session: existing, limited: null };

  const limit: LimitResult = await checkLimits(sessionLimits(opts.ipHash));
  if (!limit.ok) return { session: null, limited: limit };

  const session = await db().chatSession.create({
    data: {
      ipHash: opts.ipHash,
      userAgent: opts.userAgent?.slice(0, 300) ?? null,
      landingPath: opts.path?.slice(0, 200) ?? null,
    },
  });
  (await cookies()).set(SESSION_COOKIE, session.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
  return { session, limited: null };
}
