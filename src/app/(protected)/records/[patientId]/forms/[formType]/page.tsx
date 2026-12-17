import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Edit3, Eye, FileText, Plus } from "lucide-react";
import { getCurrentUser } from "@/lib/auth-guard";
import { FORM_TEMPLATE_MAP, isValidFormType } from "@/constants/forms";
import { getRecordWorkspace } from "@/services/record.service";
import { listFormSubmissions } from "@/services/form.service";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageBreadcrumbBar } from "@/components/shared/PageBreadcrumbBar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function FormHistoryOrEntryPage({
  params,
}: {
  params: Promise<{ patientId: string; formType: string }>;
}) {
  const { patientId: rawPatientId, formType } = await params;
  const patientId = decodeURIComponent(rawPatientId);

  if (!isValidFormType(formType)) {
    notFound();
  }

  const user = await getCurrentUser();
  const template = FORM_TEMPLATE_MAP[formType];
  const workspace = await getRecordWorkspace(patientId, user ?? undefined);
  if (!workspace) {
    notFound();
  }

  const submissions = await listFormSubmissions({
    patientId,
    formType,
    user: user ?? undefined,
  });

  // For single-instance forms, go directly to existing submission or /new
  if (!template.repeatable) {
    const existing = submissions[0];
    if (!existing) {
      redirect(`/records/${encodeURIComponent(patientId)}/forms/${formType}/new`);
    }
    if (existing.status === "draft" && existing.canEdit) {
      redirect(
        `/records/${encodeURIComponent(patientId)}/forms/${formType}/${existing._id}/edit`
      );
    }
    redirect(
      `/records/${encodeURIComponent(patientId)}/forms/${formType}/${existing._id}`
    );
  }

  const basePath = `/records/${encodeURIComponent(patientId)}/forms/${formType}`;

  return (
    <div className="space-y-5">
      <PageBreadcrumbBar
        backHref={`/records/${encodeURIComponent(patientId)}`}
        items={[
          { label: "Records", href: "/records" },
          {
            label: workspace.patient.patientId,
            href: `/records/${encodeURIComponent(patientId)}`,
          },
          { label: template.formTitle },
        ]}
      />

      <Card className="border-slate-200/90 bg-white overflow-hidden shadow-2xs">
        <div className="h-1 bg-gradient-to-r from-[#0f2d46] via-[#0e6f85] to-teal-500" />
        <CardContent className="p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-[#0f2942]">
                  {template.formTitle}
                </h1>
                <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-[#e1effb] text-[#0f2942]">
                  {template.formCode}
                </span>
                {template.clinicalApprovalRequired && (
                  <StatusBadge variant="warning" label="Clinical approval required" />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                <span className="font-semibold text-[#0f2942]">
                  Patient ID: {workspace.patient.patientId}
                </span>
                <span>
                  Patient: {workspace.patient.fullName || "Unnamed Patient – Draft"}
                </span>
              </div>
            </div>
            <Link href={`${basePath}/new`} className="shrink-0">
              <Button size="sm">
                <Plus className="size-4" />
                <span>Add New Submission</span>
              </Button>
            </Link>
          </div>
          <p className="text-xs text-slate-500 border-t border-slate-100 pt-2.5">
            {template.timingNote}
          </p>
        </CardContent>
      </Card>

      {submissions.length === 0 ? (
        <Card className="border-slate-200 border-dashed bg-white">
          <CardContent className="py-12 px-4 flex flex-col items-center justify-center text-center space-y-3">
            <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
              <FileText className="size-5" />
            </div>
            <p className="text-sm font-medium text-slate-700">
              No submissions recorded yet.
            </p>
            <Link href={`${basePath}/new`}>
              <Button size="sm">
                <Plus className="size-4" />
                <span>Add New Submission</span>
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead className="text-xs font-semibold text-[#0f2942]">
                    Session / Entry
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-[#0f2942]">
                    Saved Date
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-[#0f2942]">
                    Status
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-[#0f2942]">
                    Revision
                  </TableHead>
                  <TableHead className="text-right text-xs font-semibold text-[#0f2942]">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {submissions.map((sub, idx) => {
                  const label = sub.sessionNumber
                    ? `Session ${String(sub.sessionNumber).padStart(2, "0")}`
                    : `Submission #${submissions.length - idx}`;

                  return (
                    <TableRow key={sub._id}>
                      <TableCell className="font-medium text-sm text-[#0f2942]">
                        <span>{label}</span>
                      </TableCell>
                      <TableCell className="text-xs text-slate-600">
                        {formatDate(sub.updatedAt)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          variant={
                            sub.status === "completed" ? "completed" : "draft"
                          }
                          label={
                            sub.status === "completed" ? "Completed" : "Draft"
                          }
                        />
                      </TableCell>
                      <TableCell className="text-xs tabular-nums text-slate-500">
                        Rev {sub.revision}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link href={`${basePath}/${sub._id}`}>
                            <Button variant="outline" size="xs">
                              <Eye className="size-3" />
                              <span>View</span>
                            </Button>
                          </Link>
                          {sub.canEdit && (
                            <Link href={`${basePath}/${sub._id}/edit`}>
                              <Button variant="outline" size="xs">
                                <Edit3 className="size-3" />
                                <span>
                                  {sub.status === "completed" ? "Amend" : "Edit"}
                                </span>
                              </Button>
                            </Link>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}
    </div>
  );
}
