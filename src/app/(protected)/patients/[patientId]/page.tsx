import Link from "next/link";
import { notFound } from "next/navigation";
import { Edit3, FolderOpen } from "lucide-react";
import { getCurrentUser } from "@/lib/auth-guard";
import { getPatientDetails } from "@/services/patient.service";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PageBreadcrumbBar } from "@/components/shared/PageBreadcrumbBar";
import { FormTemplateCards } from "@/components/records/FormTemplateCards";
import { RecordExportActions } from "@/components/records/RecordExportActions";
import { AddFormDialog } from "@/components/patients/AddFormDialog";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PatientDetailsPage({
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

  const { patient, forms } = details;
  const displayName = patient.fullName || "Unnamed Patient – Draft";

  const infoItems = [
    { label: "Patient Name", value: displayName },
    { label: "Unique Patient ID", value: patient.patientId, mono: true },
    {
      label: "PEMA Registration Number",
      value: patient.externalRegistrationNumber || "—",
    },
    { label: "Date of Birth", value: formatDate(patient.dateOfBirth) },
    {
      label: "Age",
      value: patient.age !== null ? `${patient.age} years` : "—",
    },
    { label: "Sex", value: patient.sex || "—" },
    { label: "Contact Number", value: patient.contactNumber || "—" },
    { label: "Email", value: patient.email || "—" },
    { label: "Occupation", value: patient.occupation || "—" },
    {
      label: "Emergency Contact Number",
      value: patient.emergencyContactNumber || "—",
    },
    { label: "Registration Date", value: formatDate(patient.createdAt) },
    { label: "Last Updated Date", value: formatDate(patient.updatedAt) },
  ];

  return (
    <div className="space-y-5">
      <PageBreadcrumbBar
        backHref="/patients"
        items={[
          { label: "Patients", href: "/patients" },
          { label: patient.patientId },
        ]}
      />

      {/* Patient Information Card */}
      <Card className="border-slate-200/90 bg-white overflow-hidden shadow-2xs">
        <div className="h-1 bg-gradient-to-r from-[#0f2d46] via-[#0e6f85] to-teal-500" />
        <CardHeader className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0e6f85]">
                Patient Information
              </p>
              <div className="flex items-center gap-2.5 mt-0.5 flex-wrap">
                <CardTitle className="text-xl text-[#0f2942]">
                  {displayName}
                </CardTitle>
                <StatusBadge
                  variant={patient.status}
                  label={
                    patient.status === "registered"
                      ? "Registered"
                      : patient.status === "archived"
                        ? "Archived"
                        : "Draft"
                  }
                />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <RecordExportActions patient={patient} forms={forms} />
            <Link href={`/records/${encodeURIComponent(patient.patientId)}`}>
              <Button variant="outline" size="sm">
                <FolderOpen className="size-4" />
                <span>Record Workspace</span>
              </Button>
            </Link>
            {patient.canEdit && (
              <Link href={`/patients/${encodeURIComponent(patient.patientId)}/edit`}>
                <Button variant="outline" size="sm">
                  <Edit3 className="size-4" />
                  <span>Edit Patient Details</span>
                </Button>
              </Link>
            )}
            <AddFormDialog patientId={patient.patientId} forms={forms} />
          </div>
        </CardHeader>
        <CardContent className="p-5">
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
            {infoItems.map((item) => (
              <div
                key={item.label}
                className="rounded-md border border-slate-200/70 bg-slate-50/60 px-3.5 py-2.5 space-y-0.5"
              >
                <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                  {item.label}
                </dt>
                <dd
                  className={
                    item.mono
                      ? "font-semibold tabular-nums text-[#0f2942]"
                      : "font-medium text-slate-800"
                  }
                >
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      {/* Forms Section */}
      <div className="space-y-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-600">
          Clinical HBOT Forms (7)
        </h2>
        <FormTemplateCards
          patientId={patient.patientId}
          forms={forms}
          mode="patient"
        />
      </div>
    </div>
  );
}
