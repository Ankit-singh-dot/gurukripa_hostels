# Gurukripa Hostel — website

Next.js 16 site with a "Front desk" chat that answers only from the website's own content, captures enquiries into Postgres via Prisma, and shows them at `/admin/leads`.

## Setup

Requires Node ≥ 20.19 (Prisma 7). The project pins Node 22 via Volta.

```bash
cp .env.example .env.local      # then fill it in
npm install                     # also runs `prisma generate`
npm run db:deploy               # create tables in DATABASE_URL
npm run dev
```

| Variable | What it is |
| --- | --- |
| `DATABASE_URL` | Postgres connection string (Neon, Supabase, Prisma Postgres, RDS…) |
| `GROQ_API_KEY` | Groq key |
| `GROQ_CHAT_MODEL` / `GROQ_CHAT_FALLBACK_MODEL` | Main and fallback chat models. The fallback is used when the main model is rate-limited |
| `GROQ_EXTRACT_MODEL` | Pulls name / phone / interests out of conversations |
| `GROQ_GUARD_MODEL` | Prompt-injection classifier (Llama Prompt Guard 2) |
| `IP_HASH_SALT` | Long random string. Visitor IPs are stored only as salted hashes |
| `ADMIN_PASSWORD` | Password for `/admin/leads` (username `admin`) |
| `RL_*` (optional) | Override rate limits, see `lib/chat/rate-limit.ts` |

Local DB without Docker: `npx prisma dev` prints a local Postgres URL you can use as `DATABASE_URL`.

## How the chat works

- **Knowledge**: `lib/knowledge.ts` is generated from `lib/hostels.ts` and `lib/home-content.ts`, the same data the pages render. When you edit the site, the bot picks up the change automatically. Anything not on the site (fees, vacancies, timings…) is answered with "the warden shares that directly."
- **Stored data**: every message (`ChatMessage`), every conversation (`ChatSession`), and a `Lead` per conversation: name, phone (normalised to +91…), parent or student, girl or boy, residences of interest, room type, coaching/exam, move-in date, and a one-line summary. The "Have the warden call you" form writes to the same `Lead`.
- **Asking for a number**: decided in code, not by the model. It asks at most twice per conversation, never in two replies in a row, and only once the visitor shows interest (fees, visits, availability) or has asked a few questions.
- **Languages**: English, Hinglish and Hindi are detected, and the bot replies in the same language.

## Abuse protection

| Layer | Where |
| --- | --- |
| Same-origin check, 4 KB body cap, 500-char message cap, Unicode/invisible-char sanitising | `lib/chat/request.ts`, `lib/chat/guard.ts` |
| Rate limits stored in Postgres (work across instances): 8/min and 60/hour per IP, 80/day per conversation, 6 new conversations/hour per IP, 3,000 model calls/day site-wide, 5 callback forms/hour per IP | `lib/chat/rate-limit.ts` |
| In-memory burst guard (1.2 s between messages) | same |
| Injection filter: regex patterns first, then Meta's Prompt Guard classifier. Flagged messages never reach the model, and 3 strikes closes the conversation | `lib/chat/guard.ts` |
| Hardened system prompt, visitor text fenced in `<<VISITOR>>` tags, history loaded server-side only (clients can't fake earlier turns) | `lib/chat/assistant.ts` |
| Output checks: canary string and system-prompt leak detection; links rendered only for allow-listed hosts and never as raw HTML | `lib/chat/guard.ts`, `components/chat/rich-text.tsx` |
| Honeypot field on the callback form | `app/api/leads/route.ts` |

## Deploying on Vercel

Add the variables above in Project → Settings → Environment Variables. Vercel runs `npm run vercel-build`, which generates the Prisma client, applies any pending migrations to `DATABASE_URL`, then builds. Use Node 22 (Settings → Build → Node.js Version).

## Scripts

`npm run db:migrate` (new migration in dev) · `npm run db:deploy` (apply migrations in prod) · `npm run db:studio` (browse data)
