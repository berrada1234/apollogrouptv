import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { db } from "@/lib/db";
import { ATTRIBUTION_ACTION, type Attribution } from "@/lib/attribution";
import { requireRole } from "@/lib/session";
import { cn, daysFromNow } from "@/lib/utils";

export const metadata: Metadata = { title: "Conversion funnel" };

const RANGES = [7, 30, 90] as const;

const KIND_LABELS: Record<string, string> = {
  invoice: "Unpaid invoice (after 1 hour)",
  day1: "Day 1: account ready",
  day3: "Day 3: device check",
  day7: "Day 7: last reminder",
  winback1: "Win-back: 1 day after expiry",
  winback7: "Win-back: 7 days after expiry",
};

const pct = (part: number, whole: number) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : "—");

/**
 * Where sign-ups drop out (account → chose a pack → paid), where they came from, and how each reminder email performs.
 * Every figure comes from live records: customers who signed up in the selected window, and reminders sent in it.
 */
export default async function FunnelPage({ searchParams }: PageProps<"/admin/funnel">) {
  await requireRole("ADMIN");
  const sp = await searchParams;
  const range = RANGES.find((r) => String(r) === sp.range) ?? 30;
  const since = daysFromNow(-range);

  const cohort = await db.user.findMany({
    where: { role: "USER", createdAt: { gte: since } },
    select: {
      id: true,
      remindersOptOut: true,
      _count: { select: { subscriptions: true } },
      orders: { select: { status: true, amountCents: true, currency: true } },
      tickets: { where: { subject: { contains: "activation request" } }, select: { id: true }, take: 1 },
    },
  });
  const signedUp = cohort.length;
  // Choosing a pack is an invoice when online checkout is on, or an activation-request ticket when it isn't.
  const chose = cohort.filter((u) => u.orders.length > 0 || u.tickets.length > 0).length;
  const isPaid = (u: (typeof cohort)[number]) => u._count.subscriptions > 0 || u.orders.some((o) => o.status === "PAID");
  const paid = cohort.filter(isPaid).length;
  const optedOut = cohort.filter((u) => u.remindersOptOut).length;

  const steps = [
    { label: "Created an account", value: signedUp, prev: signedUp },
    { label: "Chose a pack", hint: "Invoice or activation request", value: chose, prev: signedUp },
    { label: "Paid or activated", value: paid, prev: chose },
  ];

  // Sign-ups by first-touch source (recorded at sign-up; accounts created before tracking show as "not tracked").
  const sourceLogs = cohort.length
    ? await db.auditLog.findMany({
        where: { action: ATTRIBUTION_ACTION, targetType: "user", targetId: { in: cohort.map((u) => u.id) } },
        select: { targetId: true, metadata: true },
      })
    : [];
  const sourceOf = new Map(sourceLogs.map((l) => [l.targetId, l.metadata as Attribution | null]));
  const bySource = new Map<string, { key: string; source: string; medium: string; signups: number; chose: number; paid: number; revenue: Map<string, number> }>();
  for (const u of cohort) {
    const a = sourceOf.get(u.id);
    const source = a?.source ?? "(not tracked)";
    const medium = a?.medium ?? "—";
    const key = `${source} / ${medium}`;
    const row = bySource.get(key) ?? { key, source, medium, signups: 0, chose: 0, paid: 0, revenue: new Map<string, number>() };
    row.signups++;
    if (u.orders.length > 0 || u.tickets.length > 0) row.chose++;
    if (isPaid(u)) row.paid++;
    for (const o of u.orders) if (o.status === "PAID") row.revenue.set(o.currency, (row.revenue.get(o.currency) ?? 0) + o.amountCents);
    bySource.set(key, row);
  }
  const sourceRows = [...bySource.values()].sort((a, b) => b.paid - a.paid || b.signups - a.signups);
  const money = (m: Map<string, number>) =>
    m.size ? [...m].map(([cur, cents]) => (cents / 100).toLocaleString("en-US", { style: "currency", currency: cur })).join(" + ") : "—";

  // Reminder performance: for each email, how many recipients bought afterwards.
  const reminders = await db.emailReminder.findMany({ where: { sentAt: { gte: since } }, select: { userId: true, kind: true, sentAt: true } });
  const userIds = [...new Set(reminders.map((r) => r.userId))];
  const [paidOrders, subs] = userIds.length
    ? await Promise.all([
        db.order.findMany({ where: { userId: { in: userIds }, status: "PAID" }, select: { userId: true, paidAt: true, createdAt: true } }),
        db.subscription.findMany({ where: { userId: { in: userIds } }, select: { userId: true, createdAt: true } }),
      ])
    : [[], []];
  const purchases = new Map<string, Date[]>();
  for (const o of paidOrders) purchases.set(o.userId, [...(purchases.get(o.userId) ?? []), o.paidAt ?? o.createdAt]);
  for (const s of subs) purchases.set(s.userId, [...(purchases.get(s.userId) ?? []), s.createdAt]);

  const byKind = new Map<string, { sent: number; bought: number }>();
  for (const r of reminders) {
    const kind = r.kind.split(":")[0];
    const row = byKind.get(kind) ?? { sent: 0, bought: 0 };
    row.sent++;
    if ((purchases.get(r.userId) ?? []).some((d) => d > r.sentAt)) row.bought++;
    byKind.set(kind, row);
  }
  const kindRows = Object.keys(KIND_LABELS).map((k) => ({ kind: k, label: KIND_LABELS[k], ...(byKind.get(k) ?? { sent: 0, bought: 0 }) }));
  const totalSent = kindRows.reduce((a, r) => a + r.sent, 0);

  return (
    <>
      <PageHeader
        title="Conversion funnel"
        description={`Customers who signed up in the last ${range} days, and reminder emails sent in that time.`}
        actions={
          <nav aria-label="Date range" className="inline-flex rounded-xl border border-border bg-card p-1">
            {RANGES.map((r) => (
              <Link
                key={r}
                href={r === 30 ? "/admin/funnel" : `/admin/funnel?range=${r}`}
                aria-current={r === range ? "true" : undefined}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                  r === range ? "bg-primary/15 text-light-blue" : "text-muted hover:text-text",
                )}
              >
                {r} days
              </Link>
            ))}
          </nav>
        }
      />

      <Card>
        <CardHeader title="From sign-up to purchase" description="Each bar is a share of everyone who created an account. The percentage on the right is the step's own conversion." />
        <CardBody>
          <ol className="space-y-5">
            {steps.map((s, i) => (
              <li key={s.label}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-medium text-text">
                    <span className="mr-2 text-muted">{i + 1}.</span>
                    {s.label}
                    {s.hint && <span className="ml-2 text-xs text-subtle">{s.hint}</span>}
                  </p>
                  <p className="text-sm tabular-nums text-muted">
                    <span className="font-semibold text-text">{s.value}</span>
                    {i > 0 && <span className="ml-2">{pct(s.value, s.prev)} of previous step</span>}
                  </p>
                </div>
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-inset" aria-hidden>
                  <div className="h-full rounded-full bg-[image:var(--spectrum)]" style={{ width: signedUp ? `${Math.max(2, (s.value / signedUp) * 100)}%` : "0%" }} />
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-sm text-muted">
            Overall: <span className="font-semibold text-text">{pct(paid, signedUp)}</span> of sign-ups paid.
            {optedOut > 0 && <> {optedOut} turned off reminder emails.</>}
          </p>
        </CardBody>
      </Card>

      <Card className="mt-6">
        <CardHeader
          title="Sign-ups by source"
          description="Where each customer first arrived from: UTM tags, a Google Ads click, a ?ref= link, or the site that sent them. Revenue counts paid invoices only."
        />
        <CardBody className="overflow-x-auto p-0 sm:p-0">
          <table className="w-full min-w-[620px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-subtle">
                <th className="px-5 py-3 font-medium sm:px-6">Source / medium</th>
                <th className="px-3 py-3 text-right font-medium">Sign-ups</th>
                <th className="px-3 py-3 text-right font-medium">Chose a pack</th>
                <th className="px-3 py-3 text-right font-medium">Paid</th>
                <th className="px-3 py-3 text-right font-medium">Conversion</th>
                <th className="px-5 py-3 text-right font-medium sm:px-6">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {sourceRows.map((r) => (
                <tr key={r.key} className="border-b border-border last:border-0">
                  <td className="px-5 py-3 sm:px-6">
                    <span className="font-medium text-text">{r.source}</span>
                    <span className="text-muted"> / {r.medium}</span>
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-muted">{r.signups}</td>
                  <td className="px-3 py-3 text-right tabular-nums text-muted">{r.chose}</td>
                  <td className="px-3 py-3 text-right tabular-nums text-muted">{r.paid}</td>
                  <td className="px-3 py-3 text-right tabular-nums font-semibold text-text">{pct(r.paid, r.signups)}</td>
                  <td className="px-5 py-3 text-right tabular-nums text-text sm:px-6">{money(r.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {sourceRows.length === 0 && <p className="px-5 py-4 text-sm text-muted sm:px-6">No sign-ups in this period yet.</p>}
          <p className="border-t border-border px-5 py-3 text-xs text-subtle sm:px-6">
            Tag links you share like <span className="font-mono">?utm_source=youtube&amp;utm_medium=video&amp;utm_campaign=firestick-fixes</span> to see them here by name.
          </p>
        </CardBody>
      </Card>

      <Card className="mt-6">
        <CardHeader
          title="Reminder emails"
          description="Bought after means the customer paid or was activated at any time after that email. It shows correlation, not proof the email caused it."
        />
        <CardBody className="overflow-x-auto p-0 sm:p-0">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-subtle">
                <th className="px-5 py-3 font-medium sm:px-6">Email</th>
                <th className="px-3 py-3 text-right font-medium">Sent</th>
                <th className="px-3 py-3 text-right font-medium">Bought after</th>
                <th className="px-5 py-3 text-right font-medium sm:px-6">Rate</th>
              </tr>
            </thead>
            <tbody>
              {kindRows.map((r) => (
                <tr key={r.kind} className="border-b border-border last:border-0">
                  <td className="px-5 py-3 text-text sm:px-6">{r.label}</td>
                  <td className="px-3 py-3 text-right tabular-nums text-muted">{r.sent}</td>
                  <td className="px-3 py-3 text-right tabular-nums text-muted">{r.bought}</td>
                  <td className="px-5 py-3 text-right tabular-nums font-semibold text-text sm:px-6">{pct(r.bought, r.sent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {totalSent === 0 && <p className="px-5 py-4 text-sm text-muted sm:px-6">No reminder emails were sent in this period yet.</p>}
        </CardBody>
      </Card>
    </>
  );
}
