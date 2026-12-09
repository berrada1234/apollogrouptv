import Link from "next/link";
import { BadgeCheck, CircleCheck, Headphones, Lock, ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/logo";

/** Top of the customer dashboard: who you are signed in as, and the account's protections. */
export function WelcomeCard({ firstName, emailVerified }: { firstName: string; emailVerified: boolean }) {
  const chips = [
    { icon: Lock, label: "Secure login" },
    { icon: CircleCheck, label: "Verified payments" },
    { icon: ShieldCheck, label: "SSL encrypted" },
  ];
  const chip = "flex items-center gap-2.5 rounded-xl border border-border-strong bg-white/[0.03] px-4 py-3 text-sm font-semibold text-text";
  return (
    <section
      aria-labelledby="welcome-heading"
      className="relative mb-6 overflow-hidden rounded-[20px] border border-border-strong bg-gradient-to-br from-card to-inset p-6 shadow-card sm:p-7"
    >
      <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-primary/15 blur-3xl" />
      <div className="relative">
        <div className="flex items-center gap-3">
          <BrandMark size={40} title={null} />
          <div>
            <p className="flex flex-wrap items-center gap-2 font-display text-base font-bold text-text">
              Apollo Group TV
              {emailVerified && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-2 py-0.5 text-xs font-semibold text-emerald-300">
                  <BadgeCheck className="h-3.5 w-3.5" aria-hidden /> Verified
                </span>
              )}
            </p>
            <p className="text-xs text-muted">Official customer account</p>
          </div>
        </div>

        <h1 id="welcome-heading" className="mt-6 font-display text-3xl font-bold tracking-tight text-text sm:text-4xl">
          Welcome back, <span className="text-accent">{firstName}</span>!
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
          You are using the official Apollo Group TV customer account at apollogroupr.tv.
          <br className="hidden sm:block" />{" "}
          Your account is protected by {emailVerified ? "a verified email address and " : ""}an encrypted connection.
        </p>

        <ul className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {chips.map((c) => (
            <li key={c.label} className={chip}>
              <c.icon className="h-4 w-4 shrink-0 text-accent" aria-hidden /> {c.label}
            </li>
          ))}
          <li>
            <Link href="/dashboard/support" className={`${chip} h-full transition-colors hover:border-primary/50`}>
              <Headphones className="h-4 w-4 shrink-0 text-accent" aria-hidden /> Official support
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
