"use client";

// Loaded on demand the first time a visitor opens the chat (see assistant-widget.tsx).

import { Fragment, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUp, Download, Headset, ReceiptText, RotateCcw, Tv, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Msg = { role: "user" | "assistant"; content: string };

const STARTERS = [
  { icon: Tv, text: "Will it work on my Fire TV?" },
  { icon: ReceiptText, text: "How much does a pack cost?" },
  { icon: Download, text: "How do I install the app?" },
  { icon: RotateCcw, text: "What's the refund policy?" },
];

/** WhatsApp glyph (currentColor). */
function WhatsAppIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.08.15.2 2.1 3.2 5.08 4.48.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.75-.72 2-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.31l-.34-.2-3.57.94.95-3.48-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.24-9.44 9.45-9.44 2.52 0 4.89.99 6.67 2.77a9.37 9.37 0 0 1 2.76 6.68c0 5.2-4.24 9.43-9.45 9.43m8.04-17.47A11.3 11.3 0 0 0 12.05.7C5.78.7.68 5.8.68 12.06c0 2 .52 3.96 1.52 5.68L.58 23.65l6.04-1.58a11.3 11.3 0 0 0 5.43 1.38h.01c6.26 0 11.36-5.1 11.36-11.37 0-3.04-1.18-5.89-3.33-8.04" />
    </svg>
  );
}

/** The site's prism mark on a dark disc: the assistant's face in the header and beside every reply. */
function Avatar({ size = 32, live = false }: { size?: number; live?: boolean }) {
  return (
    <span className="relative inline-grid shrink-0 place-items-center rounded-full border border-primary/30 bg-[#070b1f]" style={{ width: size, height: size }}>
      <Image src="/brand/apollo-mark.png" alt="Apollo Group TV assistant" width={Math.round(size * 0.62)} height={Math.round(size * 0.62)} loading="eager" />
      {live && (
        <span className="absolute -bottom-0.5 -right-0.5 grid h-3 w-3 place-items-center rounded-full bg-[#070b1f]" aria-hidden>
          <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_6px_rgb(52_211_153/0.9)]" />
        </span>
      )}
    </span>
  );
}

/** Renders the assistant's small Markdown subset: internal [links](/path), **bold**, line breaks and "- " / "1." lists. */
function Rich({ text }: { text: string }) {
  const inline = (line: string, key: string) =>
    line.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/g).map((part, i) => {
      const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
      // Only links into this site are rendered as links; anything else stays plain text.
      if (link && link[2].startsWith("/") && !link[2].startsWith("//"))
        return (
          <Link key={`${key}-${i}`} href={link[2]} className="font-medium text-primary underline decoration-primary/40 underline-offset-[3px] hover:decoration-primary">
            {link[1]}
          </Link>
        );
      if (link) return <Fragment key={`${key}-${i}`}>{link[1]}</Fragment>;
      const bold = /^\*\*([^*]+)\*\*$/.exec(part);
      if (bold) return <strong key={`${key}-${i}`} className="font-semibold text-text">{bold[1]}</strong>;
      return <Fragment key={`${key}-${i}`}>{part}</Fragment>;
    });
  return (
    <>
      {text.split(/\n{2,}/).map((block, b) => {
        const lines = block.split("\n").filter(Boolean);
        const ordered = lines.length > 0 && lines.every((l) => /^\s*\d+\.\s/.test(l));
        const bullets = lines.length > 0 && lines.every((l) => /^\s*[-•]\s/.test(l));
        if (ordered || bullets) {
          const List = ordered ? "ol" : "ul";
          return (
            <List key={b} className={cn("my-2 space-y-1.5 pl-5", ordered ? "list-decimal marker:text-primary" : "list-disc marker:text-primary/70")}>
              {lines.map((l, i) => (
                <li key={i} className="pl-1">
                  {inline(l.replace(/^\s*([-•]|\d+\.)\s/, ""), `${b}-${i}`)}
                </li>
              ))}
            </List>
          );
        }
        return (
          <p key={b} className="my-2 first:mt-0 last:mb-0">
            {lines.map((l, i) => (
              <Fragment key={i}>
                {i > 0 && <br />}
                {inline(l, `${b}-${i}`)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </>
  );
}

/** One reply from the assistant: avatar, then open text set against a thin cyan rule. */
function Reply({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      <Avatar size={28} />
      <div className="min-w-0 flex-1 border-l border-primary/30 pl-3 text-[0.9375rem] leading-[1.6] text-text/90">{children}</div>
    </div>
  );
}

/**
 * The chat panel. Answers come from /api/assistant (site content + live prices).
 * The conversation lives only in this tab; nothing is stored on our side. Stays mounted while closed so the
 * conversation survives closing and reopening.
 */
export default function AssistantPanel({ open, onClose, whatsapp }: { open: boolean; onClose: () => void; whatsapp: string }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const humanHref = whatsapp ? `https://wa.me/${whatsapp}` : "/contact";

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Grow the input with its text, up to about four lines.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  }, [draft]);

  async function send(text: string) {
    const question = text.trim().slice(0, 1500);
    if (!question || busy) return;
    const history: Msg[] = [...messages, { role: "user" as const, content: question }].slice(-15);
    setMessages([...history, { role: "assistant", content: "" }]);
    setDraft("");
    setBusy(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history[0].role === "user" ? history : history.slice(1) }),
      });
      if (!res.ok || !res.body) {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(err?.error ?? "The assistant didn't respond. Try again in a moment, or [contact our team](/contact).");
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        setMessages([...history, { role: "assistant", content: answer }]);
      }
    } catch (e) {
      setMessages([...history, { role: "assistant", content: e instanceof Error ? e.message : "Something went wrong." }]);
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  return (
    <section
      id="assistant-panel"
      aria-label="Apollo Group TV assistant"
      className={cn(
        // Kept mounted while closed so the conversation survives; the open animation replays each time it's shown.
        open ? "flex" : "hidden",
        "assistant-panel fixed inset-x-2 bottom-[calc(5.75rem+var(--chat-lift,0px))] top-[max(4.5rem,env(safe-area-inset-top))] z-50 flex-col overflow-hidden rounded-[22px] border border-white/10 bg-[#0a0f26]/[0.97] shadow-[0_30px_80px_-20px_rgb(0_0_0/0.8),0_0_0_1px_rgb(70_224_255/0.06)] backdrop-blur-xl sm:inset-x-auto sm:right-5 sm:top-auto sm:h-[min(40rem,calc(100dvh-8rem))] sm:w-[25rem]",
      )}
    >
      {/* A faint spectrum light along the top edge ties the panel to the launcher. */}
      <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[image:var(--spectrum)] opacity-70" aria-hidden />

      <header className="flex items-center gap-3 px-4 pb-3 pt-4">
        <Avatar size={40} live />
        <div className="min-w-0 flex-1">
          <p className="font-hero text-[1.0625rem] font-medium tracking-[-0.02em] text-text">Apollo Help</p>
          <p className="text-xs text-muted">
            <b className="font-semibold text-emerald-300">Online</b> now, replies in seconds
          </p>
        </div>
        {!whatsapp ? (
          <a
            href={humanHref}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/10 px-3 text-xs font-medium text-muted transition-colors hover:border-primary/40 hover:text-text"
          >
            <Headset className="h-3.5 w-3.5" aria-hidden /> A person
          </a>
        ) : null}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-white/[0.06] hover:text-text"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </header>

      {/* The way to a person: the whole row opens WhatsApp, the green pill is the visible button */}
      {whatsapp ? (
        <a
          href={humanHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Talk to a person: chat with our team on WhatsApp (opens in a new tab)"
          className="group mx-4 mb-3 flex items-center gap-2.5 rounded-2xl border border-[#25D366]/25 bg-[#25D366]/[0.07] py-2.5 pl-2.5 pr-2 transition hover:border-[#25D366]/50 hover:bg-[#25D366]/[0.12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366]"
        >
          <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#25D366] text-white">
            <WhatsAppIcon className="h-5 w-5" />
            <span className="absolute -right-0.5 -top-0.5 grid h-3.5 w-3.5 place-items-center rounded-full bg-[#0a0f26]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#25D366]" />
            </span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold leading-tight text-text">Talk to a person</span>
            <span className="block truncate text-xs leading-tight text-muted">Our team on WhatsApp</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#25D366] px-3 py-2 text-xs font-bold text-[#052e16] shadow-[0_8px_20px_-8px_rgb(37_211_102/0.7)] transition group-hover:brightness-105">
            <WhatsAppIcon className="h-4 w-4" />
            {/* Shorter on narrow phones, so "Our team on WhatsApp" stays whole */}
            <span className="min-[410px]:hidden">Chat now</span>
            <span className="hidden min-[410px]:inline">Chat on WhatsApp</span>
          </span>
        </a>
      ) : null}

      <div ref={listRef} className="flex-1 space-y-5 overflow-y-auto overscroll-contain border-t border-white/[0.06] px-4 py-5" aria-live="polite">
        <Reply>
          <p>Hi, I&apos;m Apollo&apos;s assistant. Ask me about packs and prices, installing the app on your device, payments or renewals.</p>
        </Reply>

        {messages.length === 0 && (
          <div className="pl-[2.375rem]">
            <p className="mb-2 text-xs text-subtle">Popular questions</p>
            <ul className="space-y-1.5">
              {STARTERS.map(({ icon: Icon, text }) => (
                <li key={text}>
                  <button
                    type="button"
                    onClick={() => void send(text)}
                    className="flex w-full items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-2.5 text-left text-sm text-text transition-colors hover:border-primary/40 hover:bg-primary/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-3.5 w-3.5" aria-hidden />
                    </span>
                    {text}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="flex justify-end">
              <p className="max-w-[82%] whitespace-pre-wrap rounded-[18px] rounded-br-md bg-gradient-to-br from-primary/25 to-violet/20 px-3.5 py-2.5 text-[0.9375rem] leading-[1.5] text-text ring-1 ring-inset ring-white/10">
                {m.content}
              </p>
            </div>
          ) : (
            <Reply key={i}>
              {m.content ? (
                <Rich text={m.content} />
              ) : (
                <span className="assistant-signal inline-flex h-5 items-end gap-[3px]" role="status" aria-label="Apollo is typing">
                  <span />
                  <span />
                  <span />
                </span>
              )}
            </Reply>
          ),
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(draft);
        }}
        className="border-t border-white/[0.06] px-3 pb-3 pt-3"
      >
        <div className="flex items-end gap-2 rounded-2xl border border-white/10 bg-[#070b1f] p-1.5 transition-colors focus-within:border-primary/50">
          <label htmlFor="assistant-input" className="sr-only">
            Your question
          </label>
          <textarea
            ref={inputRef}
            id="assistant-input"
            rows={1}
            maxLength={1500}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send(draft);
              }
            }}
            placeholder="Ask a question"
            className="max-h-28 min-h-10 flex-1 resize-none bg-transparent px-2.5 py-2 text-[0.9375rem] text-text placeholder:text-subtle focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || !draft.trim()}
            aria-label="Send"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[image:var(--spectrum)] text-on-primary transition-opacity disabled:opacity-30"
          >
            <ArrowUp className="h-5 w-5" strokeWidth={2.5} aria-hidden />
          </button>
        </div>
        <p className="mt-2 px-1 text-[11px] leading-4 text-subtle">
          Answers come from an AI and can be wrong. Never share passwords or card details. For your account,{" "}
          <Link href="/dashboard/support/new" className="underline underline-offset-2 hover:text-muted">
            open a ticket
          </Link>
          .
        </p>
      </form>
    </section>
  );
}
