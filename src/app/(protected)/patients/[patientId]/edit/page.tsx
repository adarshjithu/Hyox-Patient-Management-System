import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getCurrentUser } from "@/lib/auth-guard";
import { getPatientDetails } from "@/services/patient.service";
import { PatientEditClient } from "@/components/patients/PatientEditClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageBreadcrumbBar } from "@/components/shared/PageBreadcrumbBar";
import { toDateInputValue } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EditPatientPage({
  params,
}: {
  params: Promise<{ patientId: string }>;
}) {
  const { patientId: rawPatientId } = await params;
  const patientId = decodeURIComponent(rawPatientId);
  const user = await getCurrentUser();

  const details = await getPatientDetails(patientId, user ?? undefined);
  if (!details) {
    notFound();
  }

  const p = details.patient;
  if (!p.canEdit) {
    return (
      <div className="max-w-xl space-y-4">
        <PageBreadcrumbBar
          backHref={`/patients/${encodeURIComponent(p.patientId)}`}
          items={[
            { label: "Patients", href: "/patients" },
            {
              label: p.patientId,
              href: `/patients/${encodeURIComponent(p.patientId)}`,
            },
            { label: "Edit" },
          ]}
        />
        <Card className="border-amber-200 bg-white">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2 text-amber-700">
              <ShieldAlert className="size-5" />
              <CardTitle className="text-base">Edit Permission Restricted</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-600">
            <p>
              Sub-admin accounts can only edit patient records that they created. You can
              still view this patient record and create new clinical forms.
            </p>
            <Link href={`/patients/${encodeURIComponent(p.patientId)}`}>
              <Button size="sm" variant="outline">
                View Patient Details
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <PatientEditClient
      patient={{
        patientId: p.patientId,
        fullName: p.fullName,
        externalRegistrationNumber: p.externalRegistrationNumber,
        dateOfBirth: toDateInputValue(p.dateOfBirth),
        sex: p.sex,
        contactNumber: p.contactNumber,
        email: p.email,
        occupation: p.occupation,
        emergencyContactNumber: p.emergencyContactNumber,
        status: p.status,
      }}
    />
  );
}
