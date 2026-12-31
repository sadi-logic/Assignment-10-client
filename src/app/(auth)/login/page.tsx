import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { BadgeCheck, HeartHandshake, ShieldCheck } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { auth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { safeNextPath } from "@/lib/auth-redirect";

export const metadata: Metadata = {
  title: "Log in",
  description:
    "Log in to your Bechedaw.com account to keep browsing verified pre-loved listings and manage your purchases.",
};

interface LoginPageProps {
  searchParams: Promise<{ next?: string | string[] }>;
}

const LOGIN_POINTS = [
  {
    icon: BadgeCheck,
    title: "Verified sellers",
    text: "Every seller is reviewed and approved by our admin team before they can list.",
  },
  {
    icon: ShieldCheck,
    title: "Moderated listings",
    text: "An admin checks each listing before it goes live — no spam, no surprises.",
  },
  {
    icon: HeartHandshake,
    title: "Community-first",
    text: "Buy and sell pre-loved goods with people in your neighbourhood.",
  },
];

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const next = safeNextPath(rawNext);

  let session: Awaited<ReturnType<typeof auth.api.getSession>> = null;
  try {
    await connectToDatabase();
    session = await auth.api.getSession({ headers: await headers() });
  } catch {
    session = null;
  }

  if (session) redirect(next ?? "/");

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Your next great find is waiting."
      description="Log in to pick up right where you left off — your Bechedaw account keeps browsing, buying and selling in one place."
      points={LOGIN_POINTS}
    >
      <LoginForm next={next} />
    </AuthShell>
  );
}
