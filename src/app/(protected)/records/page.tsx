import { getCurrentUser } from "@/lib/auth-guard";
import { listRecords } from "@/services/record.service";
import { RecordsListClient } from "@/components/records/RecordsListClient";

export const dynamic = "force-dynamic";

export default async function RecordsPage() {
  const user = await getCurrentUser();
  const initialData = await listRecords({
    page: 1,
    limit: 10,
    status: "all",
    ownership: "all",
    sortDir: "asc",
    user: user ?? undefined,
  });

  return <RecordsListClient initialData={initialData} />;
}
