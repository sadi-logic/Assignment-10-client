import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { dashboardHome, requireUser } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardIndexPage() {
  const user = await requireUser("/dashboard");
  redirect(dashboardHome(user.role));
}
