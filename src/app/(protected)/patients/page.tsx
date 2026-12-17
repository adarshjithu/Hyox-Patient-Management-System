import { getCurrentUser } from "@/lib/auth-guard";
import { listPatients } from "@/services/patient.service";
import { PatientsListClient } from "@/components/patients/PatientsListClient";

export const dynamic = "force-dynamic";

export default async function PatientsPage() {
  const user = await getCurrentUser();
  const initialData = await listPatients({
    page: 1,
    limit: 10,
    status: "registered",
    ownership: "all",
    user: user ?? undefined,
  });

  return <PatientsListClient initialData={initialData} />;
}
