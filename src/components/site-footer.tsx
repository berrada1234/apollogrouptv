import Link from "next/link";
import { ArrowUpRight, Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Logo } from "@/components/logo";
import { buttonClasses } from "@/components/ui/button";
import { defaultSettings, getSettings, type Settings } from "@/lib/settings";
import { footerNav, siteConfig } from "@/lib/site";

/* Brand glyphs for the social links (lucide no longer ships brand icons). 24×24, filled. */
const socialIcons: Partial<Record<keyof Settings["social"], { label: string; path: React.ReactNode }>> = {
  x: { label: "X", path: <path d="M18.9 2H22l-6.8 7.8L23 22h-6.2l-4.8-6.3L6.4 22H3.3l7.3-8.3L1 2h6.3l4.4 5.8L18.9 2Zm-1.1 18h1.7L6.3 3.9H4.5L17.8 20Z" /> },
  facebook: { label: "Facebook", path: <path d="M14 8.5V6.8c0-.8.2-1.3 1.4-1.3H17V2.2c-.3-.1-1.4-.2-2.6-.2C11.8 2 10 3.6 10 6.5v2H7.2v3.7H10V22h4v-9.8h3l.4-3.7H14Z" /> },
  instagram: {
    label: "Instagram",
    path: (
      <path d="M12 2.2c3.2 0 3.6 0 4.8.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9-.1-1.3-.1-1.6-.1-4.8s0-3.6.1-4.8C2.4 4 3.9 2.4 7.2 2.3c1.2-.1 1.6-.1 4.8-.1ZM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4Zm5.2-9.6a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z" />
    ),
  },
  youtube: { label: "YouTube", path: <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.2 3.6-6.2 3.6Z" /> },
  tiktok: { label: "TikTok", path: <path d="M16.6 2h-3.4v13.6a3 3 0 1 1-3-3c.3 0 .6 0 .9.1V9.2a6.4 6.4 0 1 0 5.5 6.4V8.7a8 8 0 0 0 4.7 1.5V6.8a4.7 4.7 0 0 1-4.7-4.8Z" /> },
  pinterest: {
    label: "Pinterest",
    path: (
      <path d="M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.2-2 0-2.9l1.2-5s-.3-.6-.3-1.5c0-1.4.8-2.4 1.8-2.4.9 0 1.3.6 1.3 1.4 0 .9-.5 2.1-.8 3.3-.2 1 .5 1.8 1.5 1.8 1.8 0 3.1-1.9 3.1-4.6 0-2.4-1.7-4.1-4.2-4.1-2.9 0-4.5 2.1-4.5 4.4 0 .9.3 1.8.8 2.3.1.1.1.2.1.3l-.3 1.2c0 .2-.2.2-.4.1-1.3-.6-2.1-2.5-2.1-4 0-3.3 2.4-6.3 6.9-6.3 3.6 0 6.4 2.6 6.4 6 0 3.6-2.3 6.5-5.4 6.5-1.1 0-2.1-.6-2.4-1.2l-.7 2.5c-.2.9-.9 2.1-1.3 2.8A10 10 0 1 0 12 2Z" />
    ),
  },
  linkedin: {
    label: "LinkedIn",
    path: (
      <path
        fillRule="evenodd"
        d="M20.4 2H3.6A1.6 1.6 0 0 0 2 3.6v16.8A1.6 1.6 0 0 0 3.6 22h16.8a1.6 1.6 0 0 0 1.6-1.6V3.6A1.6 1.6 0 0 0 20.4 2ZM8 19H5V9.5h3V19ZM6.5 8.2a1.7 1.7 0 1 1 0-3.5 1.7 1.7 0 0 1 0 3.5ZM19 19h-3v-4.6c0-1.1 0-2.5-1.5-2.5s-1.7 1.1-1.7 2.4V19h-3V9.5h2.9v1.3c.4-.8 1.4-1.6 2.9-1.6 3.1 0 3.4 2 3.4 4.7V19Z"
      />
    ),
  },
  reddit: {
    label: "Reddit",
    path: (
      <path
        fillRule="evenodd"
        d="M22 12.1a2.2 2.2 0 0 0-3.7-1.6 10.8 10.8 0 0 0-5.8-1.8l1-4.6 3.2.7a1.6 1.6 0 1 0 .2-1l-3.6-.8a.5.5 0 0 0-.6.4l-1.1 5.3a10.8 10.8 0 0 0-5.9 1.8 2.2 2.2 0 1 0-2.4 3.6v.7c0 3.6 4.2 6.5 9.3 6.5s9.3-2.9 9.3-6.5v-.7a2.2 2.2 0 0 0 1.1-2ZM9.1 15.2a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2Zm7.3 2.6c-1.1.8-2.6 1.2-4.4 1.2s-3.3-.4-4.4-1.2a.5.5 0 0 1 .6-.8c.9.6 2.2 1 3.8 1s2.9-.4 3.8-1a.5.5 0 0 1 .6.8Zm-.3-2.6a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2Z"
      />
    ),
  },
  quora: {
    label: "Quora",
    path: <path fillRule="evenodd" d="M12 2a10 10 0 1 0 4.3 19l1.6 2.6 2.1-1.3-1.7-2.7A10 10 0 0 0 12 2Zm3.5 15.7-1.6-2.6-2.1 1.3 1.5 2.4a6.8 6.8 0 1 1 2.2-1.1Z" />,
  },
  tumblr: {
    label: "Tumblr",
    path: <path d="M14.6 22c-3 0-5.2-1.5-5.2-5.2v-5.9H6.6V7.7c3-.8 4.3-3.4 4.4-5.7h3.1v5.2h3.7v3.7h-3.7v5.2c0 1.6.8 2.1 2 2.1h1.8V22h-3.3Z" />,
  },
  whatsapp: {
    label: "WhatsApp",
    path: (
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
    ),
  },
  mastodon: {
    label: "Mastodon",
    path: (
      <path d="M21.3 7.9c0-4.3-2.8-5.6-2.8-5.6C17.1 1.7 14.6 1.4 12 1.4h-.1c-2.6 0-5.1.3-6.5.9 0 0-2.8 1.3-2.8 5.6 0 1-.1 2.2 0 3.4.1 4.3.8 8.5 4.7 9.5 1.8.5 3.4.6 4.6.5 2.3-.1 3.6-.8 3.6-.8l-.1-1.7s-1.6.5-3.4.5c-1.8-.1-3.7-.2-4-2.4v-.6s1.8.4 4 .5c1.4.1 2.6-.1 4-.2 2.5-.3 4.7-1.9 5-3.3.4-2.2.4-5.4.4-5.4Zm-3.4 5.6h-2.1V8.4c0-1.1-.5-1.6-1.4-1.6-1 0-1.5.6-1.5 1.9v2.8h-2.1V8.7c0-1.3-.5-1.9-1.5-1.9-.9 0-1.4.5-1.4 1.6v5.1H5.8V8.3c0-1.1.3-1.9.8-2.5.6-.6 1.3-.9 2.2-.9 1.1 0 1.9.4 2.4 1.2l.5.9.5-.9c.5-.8 1.3-1.2 2.4-1.2.9 0 1.7.3 2.2.9.6.6.8 1.4.8 2.5v5.2Z" />
    ),
  },
  telegram: { label: "Telegram", path: <path d="M21.9 4.3 18.7 19.5c-.2 1.1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.4-5 9-8.2c.4-.4-.1-.6-.6-.2L6.3 13.1l-4.8-1.5c-1-.3-1.1-1 .2-1.5L20.5 2.9c.9-.3 1.7.2 1.4 1.4Z" /> },
};

const legalLinks = [
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/terms-and-conditions", label: "Terms of Service" },
  { href: "/refund-policy", label: "Refund Policy" },
];

async function loadSettings(): Promise<Settings> {
  // The footer must render even if the database is briefly unreachable.
  try {
    return await getSettings();
  } catch {
    return defaultSettings;
  }
}

export async function SiteFooter() {
  const { general, social, legal } = await loadSettings();
  const address = general.address || legal.entityAddress;
  const socials = (Object.keys(socialIcons) as (keyof Settings["social"])[]).filter((k) => social[k]);

  const contact = [
    general.supportEmail && { icon: Mail, label: general.supportEmail, href: `mailto:${general.supportEmail}` },
    general.whatsapp && { icon: MessageCircle, label: "WhatsApp", href: `https://wa.me/${general.whatsapp}`, external: true },
    general.supportPhone && { icon: Phone, label: general.supportPhone, href: `tel:${general.supportPhone.replace(/[^\d+]/g, "")}` },
    general.supportHours && { icon: Clock, label: general.supportHours },
    address && { icon: MapPin, label: address },
  ].filter(Boolean) as { icon: typeof Mail; label: string; href?: string; external?: boolean }[];

  return (
    <footer className="relative mt-auto overflow-hidden bg-bg">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgb(70_224_255/0.5),rgb(157_123_255/0.5),transparent)]" aria-hidden />
      <div className="pointer-events-none absolute -bottom-40 left-1/2 h-80 w-[60rem] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(122_162_255/0.12),transparent)]" aria-hidden />

      <div className="footer-cta relative mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="glass edge-spectrum flex flex-col gap-6 rounded-[24px] px-6 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-10">
          <div>
            <p className="font-hero text-xl font-medium tracking-[-0.03em] text-text sm:text-2xl">Ready when you are.</p>
            <p className="mt-2 text-sm text-muted">Create your account, choose a pack and get set up on your own screens.</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Link href="/create-account" className={buttonClasses()}>
              Create account
            </Link>
            <Link href="/plans" className={buttonClasses({ variant: "secondary" })}>
              See plans
            </Link>
          </div>
        </div>
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_3fr] lg:gap-16">
          <div className="max-w-sm">
            <Logo height={40} />
            <p className="mt-5 text-sm leading-6 text-muted">
              Live channels and an on-demand library on the screens you already own. One-time packs, a guide for every device, and support that answers in writing.
            </p>

            {contact.length > 0 && (
              <ul className="mt-6 space-y-2.5 text-sm" aria-label="Contact">
                {contact.map((c) => (
                  <li key={c.label} className="flex items-start gap-2.5 text-muted">
                    <c.icon className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                    {c.href ? (
                      <a href={c.href} className="hover:text-text" {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                        {c.label}
                      </a>
                    ) : (
                      <span>{c.label}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <Link href="/contact" className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-accent hover:text-light-blue">
              Contact & support <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
            </Link>

            {socials.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-2" aria-label="Social media">
                {socials.map((k) => (
                  <li key={k}>
                    <a
                      href={social[k]}
                      target="_blank"
                      rel="me noopener noreferrer"
                      aria-label={`${siteConfig.name} on ${socialIcons[k]!.label}`}
                      className="grid h-10 w-10 place-items-center rounded-full border border-border-strong bg-white/[0.03] text-muted transition-[color,border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-accent/50 hover:text-text"
                    >
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
                        {socialIcons[k]!.path}
                      </svg>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 xl:grid-cols-6">
            {footerNav.map((group) => (
              <nav key={group.title} aria-label={group.title}>
                {/* A label, not a heading: footer columns repeat on every page and would clutter each page outline. */}
                <p className="text-sm font-semibold text-text">{group.title}</p>
                <ul className="mt-4 space-y-2.5">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="text-sm text-muted transition-colors hover:text-text">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-4 border-t border-border pt-6 text-xs text-subtle md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} {siteConfig.name}. All rights reserved. Only authorized, properly licensed content is listed in our catalog.
          </p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {legalLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="hover:text-text">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
