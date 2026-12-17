import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, Hash, User } from "lucide-react";
import { getCurrentUser } from "@/lib/auth-guard";
import { getRecordWorkspace } from "@/services/record.service";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PageBreadcrumbBar } from "@/components/shared/PageBreadcrumbBar";
import { FormTemplateCards } from "@/components/records/FormTemplateCards";
import { RecordExportActions } from "@/components/records/RecordExportActions";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function RecordWorkspacePage({
  params,
}: {
  params: Promise<{ patientId: string }>;
}) {
  const { patientId } = await params;
  const user = await getCurrentUser();

  const workspace = await getRecordWorkspace(
    decodeURIComponent(patientId),
    user ?? undefined
  );
  if (!workspace) {
    notFound();
  }

  const { patient, forms } = workspace;
  const displayName = patient.fullName || "Unnamed Patient – Draft";

  return (
    <div className="space-y-5">
      {/* Breadcrumb Bar */}
      <PageBreadcrumbBar
        backHref="/records"
        items={[
          { label: "Records", href: "/records" },
          { label: patient.patientId },
        ]}
      />

      {/* Record Workspace Header Card */}
      <Card className="border-slate-200/90 bg-white overflow-hidden shadow-2xs">
        <div className="h-1 bg-gradient-to-r from-[#0f2d46] via-[#0e6f85] to-teal-500" />
        <CardContent className="p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl font-bold text-[#0f2942]">
                  {displayName}
                </h1>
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
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-semibold px-2.5 py-0.5 rounded-lg bg-[#e1effb] text-[#0f2942]">
                  <Hash className="size-3.5 text-[#0e6f85]" />
                  {patient.patientId}
                </span>
                {patient.externalRegistrationNumber && (
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                    PEMA Reg: {patient.externalRegistrationNumber}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="size-3.5 text-slate-400" />
                  Created: {formatDate(patient.createdAt)}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <RecordExportActions patient={patient} forms={forms} />
              {patient.status === "registered" && (
                <Link
                  href={`/patients/${encodeURIComponent(patient.patientId)}`}
                  className="shrink-0"
                >
                  <Button variant="outline" size="sm">
                    <User className="size-4" />
                    <span>View Patient Profile</span>
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Seven Medical Forms List */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-600">
            Clinical HBOT Documentation Forms (7)
          </h2>
        </div>
        <FormTemplateCards
          patientId={patient.patientId}
          forms={forms}
          mode="workspace"
        />
      </div>
    </div>
  );
}
