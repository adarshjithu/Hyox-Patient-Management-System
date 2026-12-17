import { AlertTriangle, FileCheck2, History } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { formatDateTime } from "@/lib/utils";
import type { FormTemplateMeta } from "@/types";

export function FormSection({
  number,
  title,
  subtitle,
  children,
}: {
  number?: number | string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-slate-200/90 bg-white overflow-hidden shadow-2xs">
      <div className="bg-gradient-to-r from-[#0f2d46] to-[#133b5c] text-white px-4 py-2.5 flex items-center gap-2.5">
        {number !== undefined && (
          <span className="inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded bg-[#0e6f85] text-white text-xs font-bold shadow-2xs">
            {number}
          </span>
        )}
        <div className="min-w-0">
          <h2 className="text-xs sm:text-sm font-semibold tracking-wide uppercase">
            {title}
          </h2>
          {subtitle && (
            <p className="text-[11px] text-slate-200 font-normal normal-case">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      <div className="p-4 space-y-4">{children}</div>
    </section>
  );
}

export function ControlledFormHeader({
  template,
  effectiveDate,
  onEffectiveDateChange,
  disabled,
}: {
  template: FormTemplateMeta;
  effectiveDate?: string;
  onEffectiveDateChange?: (val: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs">
      <div className="h-1 bg-gradient-to-r from-[#0f2d46] via-[#0e6f85] to-teal-500" />
      <div className="p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0e6f85]">
              Hyperbaric Oxygen at PEMA | Clinically Enabled by HYOX
            </p>
            <h1 className="text-lg sm:text-xl font-bold text-[#0f2942] mt-0.5">
              {template.formTitle}
            </h1>
            {template.subtitle && (
              <p className="text-xs text-slate-500">{template.subtitle}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#e1effb] text-[#0f2942]">
              {template.formCode}
            </span>
            <span className="text-xs px-2.5 py-1 rounded bg-slate-100 text-slate-700 border border-slate-200">
              Version {template.formVersion}
            </span>
            {template.clinicalApprovalRequired && (
              <StatusBadge variant="warning" label="Clinical approval required" />
            )}
          </div>
        </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
        <p className="leading-relaxed">{template.timingNote}</p>
        {onEffectiveDateChange && template.formType !== "initial_assessment" && template.formType !== "client_feedback" && (
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-medium text-slate-700 whitespace-nowrap">
              Effective date:
            </span>
            <input
              type="date"
              value={effectiveDate || ""}
              disabled={disabled}
              onChange={(e) => onEffectiveDateChange(e.target.value)}
              className="h-7 rounded border border-slate-300 bg-white px-2 text-xs text-slate-800 disabled:bg-slate-50"
            />
          </div>
        )}
      </div>

      {template.clinicalApprovalRequired && (
        <div className="flex items-center gap-2 rounded bg-amber-50/70 border border-amber-200 px-3 py-1.5 text-[11px] text-amber-900">
          <AlertTriangle className="size-3.5 shrink-0 text-amber-700" />
          <span>
            Controlled form ({template.formCode}) — Status: Clinical approval required. Verify current approved version before clinical use.
          </span>
        </div>
      )}
      </div>
    </div>
  );
}

export interface RevisionItem {
  _id: string;
  revision: number;
  status: string;
  amendedByName: string;
  amendedAt: string;
  reasonForAmendment: string;
}

export function RevisionHistoryCard({
  revisions,
  currentRevision,
}: {
  revisions: RevisionItem[];
  currentRevision: number;
}) {
  if (!revisions || revisions.length === 0) return null;

  return (
    <Card className="border-slate-200 bg-white">
      <CardHeader className="py-3 px-4 border-b border-slate-100">
        <CardTitle className="text-sm font-semibold text-[#0f2942] flex items-center gap-2">
          <History className="size-4 text-[#0e6f85]" />
          <span>Version & Amendment History (Current: Rev {currentRevision})</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4 space-y-2.5">
        {revisions.map((rev) => (
          <div
            key={rev._id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs"
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <FileCheck2 className="size-3.5 text-slate-500" />
                <span className="font-semibold text-[#0f2942]">
                  Previous Revision {rev.revision}
                </span>
                <span className="text-slate-500">
                  amended by {rev.amendedByName || "Authorized Staff"}
                </span>
              </div>
              <p className="text-slate-700">
                <span className="font-medium">Reason:</span> {rev.reasonForAmendment}
              </p>
            </div>
            <span className="text-slate-500 shrink-0">
              {formatDateTime(rev.amendedAt)}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
