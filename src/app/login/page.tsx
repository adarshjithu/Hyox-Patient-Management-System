import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { checkDatabaseHealth } from "@/lib/mongodb";
import { User } from "@/models/User";
import { isDemoLoginEnabled } from "@/lib/demo-token";
import { DatabaseConfigScreen } from "@/components/shared/DatabaseConfigScreen";
import { LoginClient } from "@/components/auth/LoginClient";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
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
  if (session?.user) {
    redirect("/records");
  }

  const userCount = await User.countDocuments();

  return (
    <LoginClient
      initialNeedsSetup={userCount === 0}
      demoLoginEnabled={isDemoLoginEnabled()}
    />
  );
}
