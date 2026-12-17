"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  FileDown,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient, extractApiError } from "@/lib/api-client";
import {
  exportPatientsBatchAsCsv,
  exportPatientsBatchAsPdf,
} from "@/lib/form-export";
import type { BatchExportPatientEntry } from "@/services/patient.service";
import { cn, formatDate } from "@/lib/utils";

type DatePreset = "today" | "this_week" | "this_month" | "custom";

const DATE_PRESETS: Array<{ key: DatePreset; label: string }> = [
  { key: "today", label: "Today" },
  { key: "this_week", label: "This Week" },
  { key: "this_month", label: "This Month" },
  { key: "custom", label: "Custom Date Range" },
];

function toInputDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function resolveDateRange(
  preset: DatePreset,
  customFrom: string,
  customTo: string
): {
  dateFromIso: string;
  dateToIso: string;
  label: string;
  fileTag: string;
  valid: boolean;
} {
  const now = new Date();
  let start: Date;
  let end: Date;

  if (preset === "today") {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    return {
      dateFromIso: start.toISOString(),
      dateToIso: end.toISOString(),
      label: `Today (${formatDate(start)})`,
      fileTag: toInputDate(start),
      valid: true,
    };
  }

  if (preset === "this_week") {
    const day = now.getDay(); // 0=Sun..6=Sat
    const diffToMonday = day === 0 ? -6 : 1 - day;
    start = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + diffToMonday,
      0,
      0,
      0,
      0
    );
    end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    return {
      dateFromIso: start.toISOString(),
      dateToIso: end.toISOString(),
      label: `This Week (${formatDate(start)} - ${formatDate(end)})`,
      fileTag: `${toInputDate(start)}_to_${toInputDate(end)}`,
      valid: true,
    };
  }

  if (preset === "this_month") {
    start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    return {
      dateFromIso: start.toISOString(),
      dateToIso: end.toISOString(),
      label: `This Month (${formatDate(start)} - ${formatDate(end)})`,
      fileTag: `${toInputDate(start)}_to_${toInputDate(end)}`,
      valid: true,
    };
  }

  // Custom range
  if (!customFrom || !customTo) {
    return {
      dateFromIso: "",
      dateToIso: "",
      label: "Select start and end dates",
      fileTag: "custom",
      valid: false,
    };
  }

  const [fy, fm, fd] = customFrom.split("-").map(Number);
  const [ty, tm, td] = customTo.split("-").map(Number);
  start = new Date(fy, fm - 1, fd, 0, 0, 0, 0);
  end = new Date(ty, tm - 1, td, 23, 59, 59, 999);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return {
      dateFromIso: "",
      dateToIso: "",
      label: "Start date must be on or before end date",
      fileTag: "custom",
      valid: false,
    };
  }

  return {
    dateFromIso: start.toISOString(),
    dateToIso: end.toISOString(),
    label: `${formatDate(start)} - ${formatDate(end)}`,
    fileTag: `${customFrom}_to_${customTo}`,
    valid: true,
  };
}

interface PatientsExportActionsProps {
  search: string;
  status: string;
  ownership: "all" | "mine";
}

export function PatientsExportActions({
  search,
  status,
  ownership,
}: PatientsExportActionsProps) {
  const [format, setFormat] = useState<"pdf" | "csv" | null>(null);
  const [scope, setScope] = useState<"basic" | "whole">("basic");
  const [preset, setPreset] = useState<DatePreset>("this_month");
  const [customFrom, setCustomFrom] = useState(() => {
    const now = new Date();
    return toInputDate(new Date(now.getFullYear(), now.getMonth(), 1));
  });
  const [customTo, setCustomTo] = useState(() => toInputDate(new Date()));
  const [exporting, setExporting] = useState(false);

  const resolvedRange = useMemo(
    () => resolveDateRange(preset, customFrom, customTo),
    [preset, customFrom, customTo]
  );

  function openModal(nextFormat: "pdf" | "csv") {
    setScope("basic");
    setPreset("this_month");
    setFormat(nextFormat);
  }

  async function handleConfirmExport() {
    if (!format) return;
    if (!resolvedRange.valid) {
      toast.error(resolvedRange.label);
      return;
    }

    setExporting(true);
    try {
      const { data } = await apiClient.get<{
        entries: BatchExportPatientEntry[];
      }>("/api/patients/export", {
        params: {
          scope,
          search,
          status,
          ownership,
          dateFrom: resolvedRange.dateFromIso,
          dateTo: resolvedRange.dateToIso,
        },
        headers: { "Cache-Control": "no-store" },
      });

      const entries = data?.entries ?? [];
      if (entries.length === 0) {
        toast.error("No patients found for the selected date range and filters.");
        return;
      }

      if (format === "csv") {
        exportPatientsBatchAsCsv({
          scope,
          dateRangeLabel: resolvedRange.label,
          fileTag: resolvedRange.fileTag,
          entries,
        });
        toast.success(`Exported ${entries.length} patient(s) to CSV`);
      } else {
        await exportPatientsBatchAsPdf({
          scope,
          dateRangeLabel: resolvedRange.label,
          fileTag: resolvedRange.fileTag,
          entries,
        });
        toast.success(`Exported ${entries.length} patient(s) to PDF`);
      }
      setFormat(null);
    } catch (err) {
      toast.error(
        extractApiError(err, "Unable to export patients. Please try again.")
          .message
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9 bg-white"
          onClick={() => openModal("csv")}
        >
          <FileSpreadsheet className="size-4 text-[#0d737f]" />
          <span>Export CSV</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9 bg-white"
          onClick={() => openModal("pdf")}
        >
          <FileDown className="size-4 text-[#0f2942]" />
          <span>Export PDF</span>
        </Button>
      </div>

      <Dialog
        open={format !== null}
        onOpenChange={(open) => {
          if (!open && !exporting) setFormat(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Export Patients as {format === "pdf" ? "PDF" : "CSV"}
            </DialogTitle>
            <DialogDescription>
              Select the export type and date range. Current search, status, and
              ownership filters also apply.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-1">
            {/* Export Type */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                1. Export Type
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setScope("basic")}
                  className={cn(
                    "text-left rounded-lg border p-3 transition-all flex items-start gap-2.5",
                    scope === "basic"
                      ? "border-[#0d737f] bg-[#e3f4f2]/50 ring-1 ring-[#0d737f]"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  )}
                >
                  <div
                    className={cn(
                      "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md",
                      scope === "basic"
                        ? "bg-[#0d737f] text-white"
                        : "bg-slate-100 text-slate-600"
                    )}
                  >
                    <FileText className="size-3.5" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[#0f2942]">
                      Basic Details
                    </p>
                    <p className="text-[11px] text-slate-500 leading-snug">
                      Patient profile, contact info, and form counts.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setScope("whole")}
                  className={cn(
                    "text-left rounded-lg border p-3 transition-all flex items-start gap-2.5",
                    scope === "whole"
                      ? "border-[#0d737f] bg-[#e3f4f2]/50 ring-1 ring-[#0d737f]"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  )}
                >
                  <div
                    className={cn(
                      "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md",
                      scope === "whole"
                        ? "bg-[#0d737f] text-white"
                        : "bg-slate-100 text-slate-600"
                    )}
                  >
                    <FolderOpen className="size-3.5" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[#0f2942]">
                      Whole Record
                    </p>
                    <p className="text-[11px] text-slate-500 leading-snug">
                      Full profiles plus all 7 clinical forms and signatures.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Date Range */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Calendar className="size-3.5 text-[#0e6f85]" />
                <span>2. Date Range</span>
              </Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {DATE_PRESETS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setPreset(item.key)}
                    className={cn(
                      "rounded-lg border px-2.5 py-2 text-xs font-medium transition-all text-center",
                      preset === item.key
                        ? "border-[#0d737f] bg-[#e3f4f2]/60 text-[#0f2942] font-semibold ring-1 ring-[#0d737f]"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0f2942]"
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {preset === "custom" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1">
                    <Label htmlFor="export-date-from" className="text-xs">
                      From Date
                    </Label>
                    <Input
                      id="export-date-from"
                      type="date"
                      value={customFrom}
                      onChange={(e) => setCustomFrom(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="export-date-to" className="text-xs">
                      To Date
                    </Label>
                    <Input
                      id="export-date-to"
                      type="date"
                      value={customTo}
                      onChange={(e) => setCustomTo(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <p
                className={cn(
                  "text-[11.5px]",
                  resolvedRange.valid ? "text-slate-500" : "text-red-600"
                )}
              >
                {resolvedRange.valid
                  ? `Range: ${resolvedRange.label}`
                  : resolvedRange.label}
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={exporting}
              onClick={() => setFormat(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={exporting || !resolvedRange.valid}
              onClick={() => void handleConfirmExport()}
            >
              {exporting && <Loader2 className="size-4 animate-spin" />}
              <span>
                {exporting
                  ? "Exporting..."
                  : `Download ${format === "pdf" ? "PDF" : "CSV"}`}
              </span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
