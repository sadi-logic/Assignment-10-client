import type { Metadata } from "next";
import { Settings } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardHeader } from "@/components/dashboard/ui";
import { ProfileForm } from "@/components/dashboard/profile-form";
import { requireUser } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Profile Settings" };

export default async function ProfilePage() {
  const user = await requireUser("/dashboard/profile");

  return (
    <DashboardShell role={user.role} user={user}>
      <div className="space-y-6">
        <DashboardHeader
          eyebrow={
            <>
              <Settings className="size-3.5" aria-hidden />
              Account
            </>
          }
          title="Profile settings"
          description="Keep your name, contact details and photo up to date. These details are used for order updates and pickups once checkout opens."
        />
        <ProfileForm />
      </div>
    </DashboardShell>
  );
}
