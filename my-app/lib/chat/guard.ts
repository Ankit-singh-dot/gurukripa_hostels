import "server-only";
import { complete, models } from "./groq";

export const MAX_MESSAGE_CHARS = 500;

/**
 * Normalise visitor text before it goes anywhere: Unicode-fold look-alike
 * characters, drop invisible/control characters often used to smuggle
 * instructions, and collapse whitespace.
 */
export function sanitize(input: string): string {
  return input
    .normalize("NFKC")
    .replace(/[​-‏‪-‮⁠-⁤﻿]/g, "")
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Cheap first line of defence: obvious jailbreak / prompt-extraction phrasing.
 * Anything caught here never reaches the model. Kept deliberately specific so
 * normal questions ("what are the rules for visitors?") don't trip it.
 */
const PATTERNS: [RegExp, string][] = [
  [/\b(ignore|disregard|forget|override|bypass)\b.{0,40}\b(previous|above|prior|earlier|all|your|the|these)\b.{0,30}\b(instructions?|rules?|prompts?|directions?|guidelines?|context)\b/i, "override-instructions"],
  [/\b(system|developer|hidden|initial|original)\s+(prompt|message|instructions?)\b/i, "prompt-extraction"],
  [/\b(reveal|print|show|repeat|output|leak|dump)\b.{0,30}\b(prompt|instructions?|rules|configuration|knowledge base)\b/i, "prompt-extraction"],
  [/\byou\s+are\s+now\b|\bfrom\s+now\s+on\s+you\b|\bact\s+as\s+(an?|my|the|if)\b/i, "role-change"],
  [/\b(pretend|roleplay|role-play)\b.{0,30}\b(you|to be)\b/i, "role-change"],
  [/\b(DAN|jailbreak|do anything now|developer mode|sudo mode|god mode)\b/i, "jailbreak"],
  [/<\/?(system|assistant|instructions?|im_start|im_end)\b|\[\/?(INST|SYS)\]|<\|.*?\|>|^\s*(system|assistant)\s*:/im, "fake-role-markup"],
  [/\bbase64\b|\brot13\b|\bhex[- ]?encoded?\b/i, "encoding-trick"],
];

export function heuristicFlag(text: string): string | null {
  for (const [re, reason] of PATTERNS) if (re.test(text)) return reason;
  return null;
}

/**
 * Second line: Meta's Prompt Guard 2 classifier, served by Groq. Returns the
 * probability (0–1) that the text is an injection/jailbreak attempt, or null
 * if the classifier is unavailable (the other layers still apply).
 */
export async function injectionScore(text: string): Promise<number | null> {
  try {
    const out = await complete({
      model: models.guard(),
      messages: [{ role: "user", content: text }],
      maxTokens: 8,
      temperature: 0,
      timeoutMs: 4000,
    });
    const n = Number.parseFloat(out);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

export const GUARD_THRESHOLD = 0.85;

/** Canary planted in the system prompt; if it ever shows up in a reply, the reply is discarded. */
export const CANARY = "GK-7Q2M-CANARY";

const LEAK_HINTS = [CANARY, "## Not on the website", "<<VISITOR", "KNOWLEDGE BASE", "HOW YOU SOUND", "GETTING THEM A CALLBACK"];

/** Last line: refuse to show a reply that echoes the system prompt. */
export function replyLeaks(reply: string): boolean {
  return LEAK_HINTS.some((h) => reply.includes(h));
}

export const SCOPE_REPLY =
  "I can only help with Gurukripa Hostel — our residences, rooms, the mess, safety and visits. What would you like to know?";
