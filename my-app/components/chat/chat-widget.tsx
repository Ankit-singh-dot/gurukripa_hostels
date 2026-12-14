"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { type FormEvent, type KeyboardEvent, useCallback, useEffect, useRef, useState } from "react";
import { RichText } from "./rich-text";

type Msg = { id: string; role: "user" | "assistant"; content: string; error?: boolean };

const MAX = 500;

const STARTERS = [
  "Which residences are for girls?",
  "What's included in every room?",
  "Tell me about the mess",
  "How do I visit before deciding?",
];

let seq = 0;
const uid = () => `local-${Date.now()}-${seq++}`;

export function ChatWidget({ whatsapp }: { whatsapp: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [showCallback, setShowCallback] = useState(false);
  const [hasPhone, setHasPhone] = useState(false);

  const panel = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);

  // Restore the conversation the first time the panel opens.
  const loadedRef = useRef(false);
  const restore = useCallback(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;
    fetch("/api/chat", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { messages: Msg[]; hasPhone: boolean } | null) => {
        if (!d) return;
        setMessages((cur) => (cur.length ? cur : d.messages));
        setHasPhone(d.hasPhone);
      })
      .catch(() => {});
  }, []);

  // Focus, Escape to close, and lock page scroll on phones while open.
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => field.current?.focus(), 250);
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        launcher.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    const small = window.matchMedia("(max-width: 639px)").matches;
    if (small) document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      if (small) document.body.style.overflow = "";
    };
  }, [open]);

  // Keep the newest message in view.
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending, showCallback]);

  // Grow the textarea with its content, up to ~4 lines.
  useEffect(() => {
    const el = field.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [input]);

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || sending) return;
      setInput("");
      setShowCallback(false);
      setMessages((m) => [...m, { id: uid(), role: "user", content: text }]);
      setSending(true);
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text, path: pathname }),
        });
        const data = (await res.json().catch(() => ({}))) as { reply?: string; askCallback?: boolean; error?: string };
        if (!res.ok || !data.reply) {
          setMessages((m) => [
            ...m,
            { id: uid(), role: "assistant", content: data.error ?? "That didn't go through. Please try again.", error: true },
          ]);
          return;
        }
        setMessages((m) => [...m, { id: uid(), role: "assistant", content: data.reply! }]);
        if (data.askCallback) setShowCallback(true);
      } catch {
        setMessages((m) => [
          ...m,
          { id: uid(), role: "assistant", content: "You seem to be offline. Check your connection and try again.", error: true },
        ]);
      } finally {
        setSending(false);
      }
    },
    [pathname, sending],
  );

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(input);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(input);
    }
  };

  if (pathname?.startsWith("/admin")) return null;

  const empty = messages.length === 0;
  const left = MAX - input.length;

  return (
    <>
      {/* Launcher — sits beside the WhatsApp button */}
      <button
        ref={launcher}
        type="button"
        onClick={() => {
          restore();
          setOpen((o) => !o);
        }}
        aria-expanded={open}
        aria-controls="gk-chat"
        className={`chat-launcher group fixed bottom-[5.25rem] right-5 z-50 flex h-14 items-center gap-3 rounded-full pl-5 pr-2 text-[0.92rem] max-sm:w-14 max-sm:justify-center max-sm:p-0 shadow-[0_18px_40px_-18px_rgba(23,20,15,.7)] transition-[background,color,transform] duration-300 sm:bottom-6 sm:right-[5.75rem] ${
          open ? "bg-paper text-ink ring-1 ring-line max-sm:hidden" : "bg-ink text-paper hover:-translate-y-0.5"
        }`}
      >
        <span className="relative max-sm:sr-only">{open ? "Close" : "Ask us anything"}</span>
        <span
          className={`grid h-10 w-10 place-items-center rounded-full transition-transform duration-500 ${
            open ? "rotate-45 bg-ink text-paper" : "bg-marigold text-ink group-hover:-rotate-12"
          }`}
          aria-hidden
        >
          {open ? (
            <span className="text-xl leading-none">+</span>
          ) : (
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 5.5h16v10H9l-5 4v-14Z" strokeLinejoin="round" />
            </svg>
          )}
        </span>
      </button>

      {/* Panel */}
      <div
        id="gk-chat"
        ref={panel}
        role="dialog"
        aria-modal="false"
        aria-label="Chat with the Gurukripa front desk"
        aria-hidden={!open}
        inert={!open}
        className={`chat-panel fixed z-[60] flex flex-col overflow-hidden bg-paper text-ink max-sm:inset-0 sm:bottom-24 sm:right-6 sm:h-[min(680px,calc(100svh-8rem))] sm:w-[408px] sm:rounded-[var(--radius)] sm:border sm:border-line sm:shadow-[0_40px_80px_-30px_rgba(23,20,15,.45)] ${
          open ? "is-open" : ""
        }`}
      >
        {/* Header */}
        <header className="flex items-start gap-3 border-b border-line px-5 pb-4 pt-5">
          <span className="relative mt-0.5 block h-9 w-9 shrink-0 overflow-hidden rounded-full">
            <Image src="/icon.png" alt="" fill sizes="36px" className="object-contain" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-serif text-[1.5rem] leading-none">Front desk</p>
            <p className="eyebrow mt-1.5 flex items-center gap-2 text-[0.62rem] text-ink-3">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#3c9a5f]" />
              Gurukripa Hostel · Kota
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              launcher.current?.focus();
            }}
            className="eyebrow -mr-1 rounded-full border border-line px-3 py-1.5 text-[0.62rem] text-ink-2 transition-colors hover:border-ink hover:text-ink"
          >
            Close
          </button>
        </header>

        {/* Conversation */}
        <div ref={list} aria-live="polite" className="chat-scroll flex-1 overflow-y-auto overscroll-contain px-5 py-5">
          {empty ? (
            <div className="flex min-h-full flex-col justify-between gap-8">
              <div>
                <p className="font-serif text-[2rem] leading-[1.05]">
                  Ask about rooms, the mess, <span className="serif-i">or which house suits you.</span>
                </p>
                <p className="mt-3 text-[0.9rem] leading-relaxed text-ink-2">
                  Answers come straight from our website. For fees and vacancies, the warden will call you back.
                </p>
              </div>
              <ul className="border-t border-ink">
                {STARTERS.map((q, i) => (
                  <li key={q} className="border-b border-line">
                    <button
                      type="button"
                      onClick={() => send(q)}
                      className="group flex w-full items-center gap-4 py-3.5 text-left text-[0.95rem] transition-colors hover:bg-paper-2"
                    >
                      <span className="eyebrow w-5 text-[0.62rem] text-ink-3">0{i + 1}</span>
                      <span className="flex-1 transition-transform duration-300 group-hover:translate-x-1">{q}</span>
                      <span aria-hidden className="pr-1 text-ink-3 transition-transform duration-300 group-hover:-rotate-45 group-hover:text-ink">
                        →
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <ol className="space-y-5">
              {messages.map((m, i) => {
                const firstOfRun = i === 0 || messages[i - 1].role !== m.role;
                return m.role === "user" ? (
                  <li key={m.id} className="chat-in flex justify-end">
                    <p className="max-w-[85%] whitespace-pre-wrap rounded-[18px] rounded-br-[6px] bg-ink px-4 py-2.5 text-[0.94rem] leading-relaxed text-paper">
                      {m.content}
                    </p>
                  </li>
                ) : (
                  <li key={m.id} className="chat-in max-w-[94%]">
                    {firstOfRun && <p className="eyebrow mb-1.5 text-[0.6rem] text-ink-3">Front desk</p>}
                    <div
                      className={`text-[0.95rem] leading-relaxed text-ink-2 ${m.error ? "border-l-2 border-marigold pl-3" : ""}`}
                    >
                      <RichText text={m.content} />
                    </div>
                  </li>
                );
              })}
              {sending && (
                <li className="chat-in" aria-label="Front desk is typing">
                  <p className="eyebrow mb-2 text-[0.6rem] text-ink-3">Front desk</p>
                  <span className="typing" aria-hidden>
                    <i />
                    <i />
                    <i />
                  </span>
                </li>
              )}
            </ol>
          )}
          {showCallback && !hasPhone && (
            <div className={`chat-in ${empty ? "mt-6" : "mt-5"}`}>
              <CallbackCard
                onDone={(name) => {
                  setHasPhone(true);
                  setShowCallback(false);
                  setMessages((m) => [
                    ...m,
                    {
                      id: uid(),
                      role: "assistant",
                      content: `Thank you${name ? `, ${name}` : ""}. The warden will call you shortly — usually the same day.`,
                    },
                  ]);
                }}
              />
            </div>
          )}
        </div>

        {/* Composer */}
        <form onSubmit={onSubmit} className="border-t border-line bg-paper px-4 pb-4 pt-3">
          <div className="flex items-end gap-2 rounded-[22px] border border-line bg-paper-2/60 py-1.5 pl-4 pr-1.5 transition-colors focus-within:border-ink">
            <label htmlFor="gk-chat-input" className="sr-only">
              Your question
            </label>
            <textarea
              id="gk-chat-input"
              ref={field}
              rows={1}
              value={input}
              maxLength={MAX}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Type your question…"
              className="max-h-[120px] flex-1 resize-none bg-transparent py-2 text-[0.95rem] leading-snug outline-none placeholder:text-ink-3"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              aria-label="Send"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-paper transition-[background,opacity,transform] duration-200 hover:bg-ink-2 active:scale-95 disabled:opacity-30"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
          <div className="mt-2 flex items-center justify-between gap-3 px-1 text-[0.75rem] text-ink-3">
            <div className="flex items-center gap-3">
              {whatsapp && (
                <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="link-u hover:text-ink">
                  Prefer WhatsApp? ↗
                </a>
              )}
              {!hasPhone && !showCallback && (
                <button
                  type="button"
                  onClick={() => setShowCallback(true)}
                  className="link-u hover:text-ink"
                >
                  Request a callback
                </button>
              )}
            </div>
            <span className={`tabular-nums transition-opacity ${left < 80 ? "opacity-100" : "opacity-0"}`}>{left}</span>
          </div>
        </form>
      </div>
    </>
  );
}

function CallbackCard({ onDone }: { onDone: (name: string) => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");
  const [error, setError] = useState("");

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const honeypot = (new FormData(e.currentTarget).get("company") as string) ?? "";
    setState("saving");
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, company: honeypot }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Please try again.");
        setState("error");
        return;
      }
      onDone(name.trim().split(" ")[0]);
    } catch {
      setError("You seem to be offline.");
      setState("error");
    }
  };

  return (
    <form onSubmit={submit} className="rounded-[var(--radius-sm)] border border-line bg-paper-2 p-4">
      <p className="eyebrow text-[0.6rem] text-ink-3">Callback</p>
      <p className="mt-1 font-serif text-[1.35rem] leading-tight">Have the warden call you</p>
      <div className="mt-3 space-y-2">
        <input
          required
          name="name"
          autoComplete="name"
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          className="w-full rounded-[10px] border border-line bg-paper px-3 py-2.5 text-[0.92rem] outline-none transition-colors placeholder:text-ink-3 focus:border-ink"
        />
        <div className="flex rounded-[10px] border border-line bg-paper transition-colors focus-within:border-ink">
          <span className="border-r border-line px-3 py-2.5 font-mono text-[0.85rem] text-ink-3">+91</span>
          <input
            required
            name="phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            maxLength={14}
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/[^\d\s-]/g, ""))}
            placeholder="98290 00000"
            className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-[0.92rem] tabular-nums outline-none placeholder:text-ink-3"
          />
        </div>
        {/* Honeypot: hidden from people, irresistible to bots */}
        <input name="company" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      </div>
      {state === "error" && <p className="mt-2 text-[0.82rem] text-[#9a3b26]">{error}</p>}
      <button
        type="submit"
        disabled={state === "saving"}
        className="mt-3 w-full rounded-full bg-ink py-2.5 text-[0.9rem] text-paper transition-colors hover:bg-ink-2 disabled:opacity-50"
      >
        {state === "saving" ? "Sending…" : "Request a call"}
      </button>
      <p className="mt-2 text-center text-[0.72rem] text-ink-3">Used only to call you about a room. No spam.</p>
    </form>
  );
}
