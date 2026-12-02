import "server-only";

const ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";

export type ChatTurn = { role: "system" | "user" | "assistant"; content: string };

export const models = {
  chat: () => process.env.GROQ_CHAT_MODEL || "openai/gpt-oss-120b",
  chatFallback: () => process.env.GROQ_CHAT_FALLBACK_MODEL || "openai/gpt-oss-20b",
  extract: () => process.env.GROQ_EXTRACT_MODEL || "openai/gpt-oss-20b",
  guard: () => process.env.GROQ_GUARD_MODEL || "meta-llama/llama-prompt-guard-2-86m",
};

export class GroqError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

type Options = {
  model: string;
  messages: ChatTurn[];
  maxTokens?: number;
  temperature?: number;
  json?: boolean;
  timeoutMs?: number;
};

/** Minimal Groq chat-completions call. Returns the assistant text. */
export async function complete({ model, messages, maxTokens = 400, temperature = 0.3, json, timeoutMs = 15000 }: Options) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new GroqError("GROQ_API_KEY is not set");

  const isReasoning = model.startsWith("openai/gpt-oss");
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages,
      max_completion_tokens: maxTokens,
      temperature,
      ...(isReasoning ? { reasoning_effort: "low", include_reasoning: false } : {}),
      ...(json ? { response_format: { type: "json_object" } } : {}),
    }),
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new GroqError(`Groq ${res.status}: ${detail.slice(0, 300)}`, res.status);
  }
  const data = (await res.json()) as { choices?: { message?: { content?: string | null } }[] };
  return (data.choices?.[0]?.message?.content ?? "").trim();
}
