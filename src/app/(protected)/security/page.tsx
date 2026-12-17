import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth-guard";
import { SecurityClient } from "@/components/security/SecurityClient";

export const dynamic = "force-dynamic";

export default async function SecurityPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <SecurityClient
      user={{
        name: user.name,
        email: user.email,
        role: user.role,
        mustResetPassword: user.mustResetPassword,
      }}
    />
  );
}
