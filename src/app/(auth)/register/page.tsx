import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ShieldCheck, ShoppingBag, Sparkles, Store } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { auth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { safeNextPath } from "@/lib/auth-redirect";

export const metadata: Metadata = {
  title: "Create your account",
  description:
    "Create a free Bechedaw.com account to buy from verified sellers — or apply for a seller account to start listing pre-loved goods.",
};

interface RegisterPageProps {
  searchParams: Promise<{ next?: string | string[] }>;
}

const REGISTER_POINTS = [
  {
    icon: ShoppingBag,
    title: "Buy with confidence",
    text: "Browse admin-approved listings from sellers who have been verified by our team.",
  },
  {
    icon: Store,
    title: "Sell on your terms",
    text: "Choose a seller account, get approved by an admin, then list your pre-loved finds.",
  },
  {
    icon: ShieldCheck,
    title: "Protected by review",
    text: "Every listing and seller is checked before it reaches the marketplace.",
  },
  {
    icon: Sparkles,
    title: "Give things a second story",
    text: "Keep quality items in use and out of landfill — one sale at a time.",
  },
];

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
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
      eyebrow="Join Bechedaw"
      title="Give pre-loved things a second story."
      description="Create a free account to shop from verified sellers — or apply to start selling your own finds."
      points={REGISTER_POINTS}
    >
      <RegisterForm next={next} />
    </AuthShell>
  );
}
