import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getCurrentUser } from "@/lib/auth-guard";
import { checkDatabaseHealth } from "@/lib/mongodb";
import { AppShell } from "@/components/layout/AppShell";
import { DatabaseConfigScreen } from "@/components/shared/DatabaseConfigScreen";
import { SessionRevokedScreen } from "@/components/auth/SessionRevokedScreen";

export const dynamic = "force-dynamic";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const health = await checkDatabaseHealth();
  if (!health.ok) {
    return (
      <DatabaseConfigScreen
        message={health.message}
        errorCode={health.errorCode}
      />
    );
  }

  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return <SessionRevokedScreen />;
  }

  return <AppShell user={currentUser}>{children}</AppShell>;
}
