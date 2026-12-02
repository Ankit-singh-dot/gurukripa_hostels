import { Fragment, type ReactNode } from "react";

/**
 * Renders the assistant's reply as React nodes — never as HTML. Supports
 * paragraphs, "- " lists, **bold**, and links to an allow-list of hosts, so a
 * manipulated reply can't inject markup or send visitors somewhere unexpected.
 */
const ALLOWED_HOSTS = ["wa.me", "share.google", "maps.app.goo.gl", "maps.google.com", "www.google.com", "goo.gl"];
const URL_RE = /(https?:\/\/[^\s)\]]+)|\*\*([^*]+)\*\*|(?<![\w/])(\/residences\/[a-z0-9-]+)/g;

function safeHref(raw: string): string | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return null;
    if (typeof window !== "undefined" && u.host === window.location.host) return u.toString();
    return ALLOWED_HOSTS.includes(u.hostname) ? u.toString() : null;
  } catch {
    return null;
  }
}

function label(href: string) {
  const u = new URL(href);
  if (u.hostname === "wa.me") return "WhatsApp";
  if (u.hostname.includes("google") || u.hostname.includes("goo.gl")) return "Open in Maps";
  return u.hostname;
}

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(URL_RE)) {
    const i = m.index ?? 0;
    if (i > last) out.push(text.slice(last, i));
    if (m[1]) {
      const trimmed = m[1].replace(/[.,;:!?]+$/, "");
      const tail = m[1].slice(trimmed.length);
      const href = safeHref(trimmed);
      out.push(
        href ? (
          <a key={i} href={href} target="_blank" rel="noopener noreferrer" className="chat-link">
            {label(href)} ↗
          </a>
        ) : (
          trimmed
        ),
      );
      if (tail) out.push(tail);
    } else if (m[3]) {
      out.push(
        <a key={i} href={m[3]} className="chat-link">
          View residence →
        </a>,
      );
    } else if (m[2]) {
      out.push(
        <strong key={i} className="font-medium text-ink">
          {m[2]}
        </strong>,
      );
    }
    last = i + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const BULLET = /^\s*([-*•]|\d+[.)])\s+/;

type Block = { kind: "p" | "ul"; lines: string[] };

/** Group lines into paragraphs and lists; a blank line or a switch of kind starts a new block. */
function toBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      blocks.push({ kind: "p", lines: [] });
      continue;
    }
    const kind = BULLET.test(line) ? "ul" : "p";
    const cur = blocks.at(-1);
    if (cur && cur.kind === kind && cur.lines.length) cur.lines.push(line);
    else blocks.push({ kind, lines: [line] });
  }
  return blocks.filter((b) => b.lines.length);
}

export function RichText({ text }: { text: string }) {
  return (
    <div className="space-y-2.5">
      {toBlocks(text).map((block, b) =>
        block.kind === "ul" ? (
          <ul key={b} className="space-y-1.5">
            {block.lines.map((l, i) => (
              <li key={i} className="flex gap-2.5">
                <span aria-hidden className="mt-[0.62em] h-[3px] w-2.5 shrink-0 bg-marigold" />
                <span>{inline(l.replace(BULLET, ""))}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p key={b}>
            {block.lines.map((l, i) => (
              <Fragment key={i}>
                {i > 0 && <br />}
                {inline(l)}
              </Fragment>
            ))}
          </p>
        ),
      )}
    </div>
  );
}
