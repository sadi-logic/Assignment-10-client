import Link from "next/link";
import { ArrowRight, Clock3, RefreshCw, XCircle } from "lucide-react";
import { DashboardStatePanel } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";

const PRIMARY =
  "h-11 rounded-full bg-brand-plum px-5 text-sm font-semibold text-brand-cream hover:bg-brand-plum/90";
const OUTLINE =
  "h-11 rounded-full border-brand-border bg-brand-surface px-5 text-sm font-semibold text-brand-plum hover:border-brand-plum/25 hover:bg-brand-cream hover:text-brand-plum";

/**
 * Shown on seller listing tools while the account is still pending review or
 * was rejected — keeps the dashboard useful without exposing dead forms.
 */
export function SellerLockedPanel({
  status,
  rejectionReason,
}: {
  status: string;
  rejectionReason?: string;
}) {
  if (status === "rejected") {
    return (
      <DashboardStatePanel
        icon={XCircle}
        tone="danger"
        title="Listing tools are locked until you're approved"
        text={
          rejectionReason
            ? `Our reviewers asked for a change: “${rejectionReason}” Update your application and resubmit to unlock listing tools.`
            : "Update your shop details and resubmit your application to unlock listing tools."
        }
      >
        <Button asChild className={PRIMARY}>
          <Link href="/become-seller">
            <RefreshCw className="size-4" aria-hidden />
            Update &amp; reapply
          </Link>
        </Button>
        <Button asChild variant="outline" className={OUTLINE}>
          <Link href="/dashboard/seller">Back to overview</Link>
        </Button>
      </DashboardStatePanel>
    );
  }

  return (
    <DashboardStatePanel
      icon={Clock3}
      tone="warning"
      title="Listing tools unlock after approval"
      text="An admin is reviewing your seller account. As soon as you're approved, you can create, edit and publish listings from here — no need to apply again."
    >
      <Button asChild className={PRIMARY}>
        <Link href="/become-seller">
          View application status
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </Button>
      <Button asChild variant="outline" className={OUTLINE}>
        <Link href="/dashboard/seller">Back to overview</Link>
      </Button>
    </DashboardStatePanel>
  );
}
