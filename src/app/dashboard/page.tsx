import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OverviewContent } from "@/components/dashboard/overview";
import { WelcomeCard } from "@/components/dashboard/welcome-card";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser("/dashboard");
  // Customers who have never had a pack start on the finish-your-subscription page instead.
  if ((await db.subscription.count({ where: { userId: user.id } })) === 0) redirect("/dashboard/get-started");
  const firstName = user.name.split(" ")[0];
  return (
    <>
      <WelcomeCard firstName={firstName} emailVerified={user.emailVerified} />
      <OverviewContent user={user} />
    </>
  );
}
