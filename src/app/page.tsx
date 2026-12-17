import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { checkDatabaseHealth } from "@/lib/mongodb";
import { DatabaseConfigScreen } from "@/components/shared/DatabaseConfigScreen";

export const dynamic = "force-dynamic";

export default async function HomePage() {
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

  redirect("/login");
}
