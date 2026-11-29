import { redirect } from "next/navigation";
import DashboardShell from "@/components/dashboard/shell";
import { getCurrentUser } from "@/lib/session";
import { getOrigin } from "@/lib/origin";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  // A valid cookie for an account that no longer exists: clear it and re-login.
  if (!user) redirect("/api/auth/signout");

  const origin = await getOrigin();

  return (
    <DashboardShell user={user} origin={origin}>
      {children}
    </DashboardShell>
  );
}
