import Link from "next/link";
import { ChevronRight, FileText } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { cn, formatDate } from "@/lib/utils";
import type { WorkspaceFormOverview } from "@/services/record.service";

interface FormTemplateCardsProps {
  patientId: string;
  forms: WorkspaceFormOverview[];
  mode?: "workspace" | "patient";
}

export function FormTemplateCards({
  patientId,
  forms,
  mode = "workspace",
}: FormTemplateCardsProps) {
  return (
    <div className="space-y-2.5">
      {forms.map((form) => {
        const baseFormUrl = `/records/${encodeURIComponent(patientId)}/forms/${form.formType}`;

        let primaryHref = baseFormUrl;
        if (!form.repeatable) {
          if (form.latestSubmissionId) {
            primaryHref =
              form.status === "completed" || !form.canEditLatest
                ? `${baseFormUrl}/${form.latestSubmissionId}`
                : `${baseFormUrl}/${form.latestSubmissionId}/edit`;
          } else {
            primaryHref = `${baseFormUrl}/new`;
          }
        } else if (form.submissionCount === 0) {
          primaryHref = `${baseFormUrl}/new`;
        }

        const badgeVariant =
          form.status === "completed"
            ? "completed"
            : form.status === "draft"
              ? "draft"
              : form.optional
                ? "optional"
                : "not_started";

        const iconStyle =
          form.status === "completed"
            ? "border-teal-200 bg-teal-50 text-teal-700 group-hover:bg-teal-600 group-hover:text-white group-hover:border-teal-600"
            : form.status === "draft"
              ? "border-amber-200 bg-amber-50 text-amber-700 group-hover:bg-amber-600 group-hover:text-white group-hover:border-amber-600"
              : "border-slate-200 bg-slate-50 text-[#0f2d46] group-hover:bg-[#0e6f85] group-hover:text-white group-hover:border-[#0e6f85]";

        const accentBar =
          form.status === "completed"
            ? "border-l-teal-600"
            : form.status === "draft"
              ? "border-l-amber-500"
              : "border-l-slate-200 hover:border-l-[#0e6f85]";

        return (
          <Card
            key={form.formType}
            className={cn(
              "border-slate-200/90 border-l-4 transition-all duration-150 hover:-translate-y-[1px] hover:border-[#0e6f85]/50 hover:shadow-sm bg-white",
              accentBar
            )}
          >
            <CardContent className="p-0">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5">
                <Link
                  href={primaryHref}
                  className="flex items-start sm:items-center gap-3.5 flex-1 min-w-0 group"
                >
                  <div
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-lg border transition-colors",
                      iconStyle
                    )}
                  >
                    <FileText className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center justify-center h-5 min-w-6 px-1.5 rounded bg-slate-100 text-[11px] font-semibold tabular-nums text-slate-600">
                        {String(form.order).padStart(2, "0")}
                      </span>
                      <h3 className="text-sm font-semibold text-[#0f2942] group-hover:text-[#0d737f] transition-colors">
                        {form.formTitle}
                      </h3>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#e1effb] text-[#0f2942]">
                        {form.formCode}
                      </span>
                      {form.clinicalApprovalRequired && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                          Clinical approval required
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <StatusBadge variant={badgeVariant} label={form.statusLabel} />
                      <span>
                        Last updated:{" "}
                        <strong className="font-medium text-slate-700">
                          {form.lastUpdatedAt ? formatDate(form.lastUpdatedAt) : "—"}
                        </strong>
                      </span>
                      {form.repeatable && (
                        <span className="text-slate-600">
                          Saved submissions:{" "}
                          <strong className="font-semibold text-[#0f2942]">
                            {form.submissionCount}
                          </strong>
                        </span>
                      )}
                    </div>
                  </div>
                </Link>

                <div className="flex items-center gap-2 shrink-0 pl-12 sm:pl-0">
                  {mode === "patient" && !form.repeatable && form.latestSubmissionId ? (
                    <>
                      <Link
                        href={`${baseFormUrl}/${form.latestSubmissionId}`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0f2942] hover:bg-slate-50 transition-colors"
                      >
                        View
                      </Link>
                      {form.canEditLatest && (
                        <Link
                          href={`${baseFormUrl}/${form.latestSubmissionId}/edit`}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#0f2942] hover:bg-[#0f2d46] hover:text-white hover:border-[#0f2d46] transition-colors"
                        >
                          {form.status === "completed" ? "Amend / Edit" : "Edit"}
                        </Link>
                      )}
                    </>
                  ) : (
                    <Link
                      href={primaryHref}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#0f2942] hover:bg-[#0f2d46] hover:text-white hover:border-[#0f2d46] transition-colors"
                    >
                      <span>
                        {mode === "patient" && form.status === "not_started"
                          ? "Fill Form"
                          : "Open Form"}
                      </span>
                      <ChevronRight className="size-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
