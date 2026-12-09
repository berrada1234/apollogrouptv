"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

function WhatsAppIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.08.15.2 2.1 3.2 5.08 4.48.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.75-.72 2-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.31l-.34-.2-3.57.94.95-3.48-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.24-9.44 9.45-9.44 2.52 0 4.89.99 6.67 2.77a9.37 9.37 0 0 1 2.76 6.68c0 5.2-4.24 9.43-9.45 9.43m8.04-17.47A11.3 11.3 0 0 0 12.05.7C5.78.7.68 5.8.68 12.06c0 2 .52 3.96 1.52 5.68L.58 23.65l6.04-1.58a11.3 11.3 0 0 0 5.43 1.38h.01c6.26 0 11.36-5.1 11.36-11.37 0-3.04-1.18-5.89-3.33-8.04" />
    </svg>
  );
}

/**
 * Floating WhatsApp help, used while the assistant chat is off: a green launcher with an online dot that
 * opens a small card ("Online now, replies in seconds", then "Talk to a person" with a Chat on WhatsApp button).
 */
export function WhatsAppHelp({ whatsapp }: { whatsapp: string }) {
  const [open, setOpen] = useState(false);
  const href = `https://wa.me/${whatsapp}`;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="fixed bottom-[calc(1.25rem+var(--chat-lift,0px))] right-5 z-50 flex flex-col items-end gap-3">
      {open ? (
        <section
          role="dialog"
          aria-label="Contact our team"
          className="w-[min(26rem,calc(100vw-2.5rem))] overflow-hidden rounded-[22px] border border-white/10 bg-[#0a0f26]/[0.97] shadow-[0_30px_80px_-20px_rgb(0_0_0/0.8)] backdrop-blur-xl"
        >
          <span className="pointer-events-none block h-px bg-[image:var(--spectrum)] opacity-70" aria-hidden />
          <header className="flex items-center gap-3 px-4 pb-3 pt-3.5">
            <div className="min-w-0 flex-1">
              <p className="font-hero text-[1.0625rem] font-medium tracking-[-0.02em] text-text">Apollo Group TV</p>
              <p className="flex items-center gap-1.5 text-xs text-muted">
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#25D366]" aria-hidden />
                <span>
                  <b className="font-semibold text-[#25D366]">Online</b> now, replies in seconds
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-white/[0.06] hover:text-text"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </header>

          {/* The whole row opens WhatsApp; the green pill is the visible button */}
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Talk to a person: chat with our team on WhatsApp (opens in a new tab)"
            className="group mx-2 mb-2 flex items-center gap-2.5 rounded-2xl border border-[#25D366]/25 bg-[#25D366]/[0.07] py-2.5 pl-2 pr-2 sm:mx-3 sm:mb-3 sm:pl-2.5 transition hover:border-[#25D366]/50 hover:bg-[#25D366]/[0.12]"
          >
            <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#25D366] text-white">
              <WhatsAppIcon className="h-5 w-5" />
              <span className="absolute -right-0.5 -top-0.5 grid h-3.5 w-3.5 place-items-center rounded-full bg-[#0a0f26]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#25D366]" />
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold leading-tight text-text">Talk to a person</span>
              <span className="block truncate text-xs leading-tight text-muted">Our team on WhatsApp</span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#25D366] px-3 py-2.5 text-xs font-bold text-[#052e16] shadow-[0_8px_20px_-8px_rgb(37_211_102/0.7)] transition group-hover:brightness-105">
              <WhatsAppIcon className="h-4 w-4" />
              {/* Shorter on narrow phones, so "Our team on WhatsApp" stays whole */}
              <span className="min-[430px]:hidden">Chat now</span>
              <span className="hidden min-[430px]:inline">Chat on WhatsApp</span>
            </span>
          </a>
        </section>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? "Close the WhatsApp help" : "Chat with us on WhatsApp"}
        className="relative grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_12px_30px_-8px_rgb(37_211_102/0.7)] transition hover:-translate-y-0.5"
      >
        {open ? <X className="h-6 w-6" aria-hidden /> : <WhatsAppIcon className="h-7 w-7" />}
        {!open ? (
          <span className="absolute right-0 top-0 grid h-4 w-4 place-items-center rounded-full bg-[#060a1c]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#25D366]" />
          </span>
        ) : null}
      </button>
    </div>
  );
}
