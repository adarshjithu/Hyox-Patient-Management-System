import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth-guard";
import { listAdminUsers } from "@/services/user.service";
import { AdminUsersClient } from "@/components/admin-users/AdminUsersClient";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    redirect("/records");
  }

  const initialData = await listAdminUsers({
    page: 1,
    limit: 10,
    excludeUserId: user.id,
  });

  return (
    <AdminUsersClient currentUserId={user.id} initialData={initialData} />
  );
}
