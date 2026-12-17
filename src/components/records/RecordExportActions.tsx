"use client";

import { useState } from "react";
import {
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
import { apiClient, extractApiError } from "@/lib/api-client";
import {
  exportPatientRecordAsCsv,
  exportPatientRecordAsPdf,
  type PatientExportDetails,
} from "@/lib/form-export";
import type { WorkspaceFormOverview } from "@/services/record.service";
import type { FormSubmissionSummary } from "@/types";
import { cn } from "@/lib/utils";

interface RecordExportActionsProps {
  patient: PatientExportDetails;
  forms: WorkspaceFormOverview[];
}

export function RecordExportActions({
  patient,
  forms,
}: RecordExportActionsProps) {
  const [format, setFormat] = useState<"pdf" | "csv" | null>(null);
  const [scope, setScope] = useState<"basic" | "whole">("whole");
  const [exporting, setExporting] = useState(false);

  function openModal(nextFormat: "pdf" | "csv") {
    setScope("whole");
    setFormat(nextFormat);
  }

  async function handleConfirmExport() {
    if (!format) return;
    setExporting(true);
    try {
      let submissions: FormSubmissionSummary[] = [];
      if (scope === "whole") {
        const { data } = await apiClient.get<{
          submissions: FormSubmissionSummary[];
        }>("/api/forms", {
          params: { patientId: patient.patientId },
          headers: { "Cache-Control": "no-store" },
        });
        submissions = data?.submissions ?? [];
      }

      if (format === "csv") {
        exportPatientRecordAsCsv({
          scope,
          patient,
          forms,
          submissions,
        });
        toast.success("CSV exported");
      } else {
        await exportPatientRecordAsPdf({
          scope,
          patient,
          forms,
          submissions,
        });
        toast.success("PDF exported");
      }
      setFormat(null);
    } catch (err) {
      toast.error(
        extractApiError(err, "Unable to export record. Please try again.")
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
          className="bg-white"
          onClick={() => openModal("csv")}
        >
          <FileSpreadsheet className="size-4 text-[#0d737f]" />
          <span>Export CSV</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="bg-white"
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
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Export Record as {format === "pdf" ? "PDF" : "CSV"}
            </DialogTitle>
            <DialogDescription>
              Choose what to include in the export for{" "}
              <span className="font-semibold text-[#0f2942]">
                {patient.patientId}
              </span>
              .
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2.5 py-1">
            <button
              type="button"
              onClick={() => setScope("basic")}
              className={cn(
                "w-full text-left rounded-lg border p-3.5 transition-all flex items-start gap-3",
                scope === "basic"
                  ? "border-[#0d737f] bg-[#e3f4f2]/50 ring-1 ring-[#0d737f]"
                  : "border-slate-200 bg-white hover:border-slate-300"
              )}
            >
              <div
                className={cn(
                  "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
                  scope === "basic"
                    ? "bg-[#0d737f] text-white"
                    : "bg-slate-100 text-slate-600"
                )}
              >
                <FileText className="size-4" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-[#0f2942]">
                  Basic Details
                </p>
                <p className="text-xs text-slate-500">
                  Patient profile details and completion status overview of the 7
                  clinical forms.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setScope("whole")}
              className={cn(
                "w-full text-left rounded-lg border p-3.5 transition-all flex items-start gap-3",
                scope === "whole"
                  ? "border-[#0d737f] bg-[#e3f4f2]/50 ring-1 ring-[#0d737f]"
                  : "border-slate-200 bg-white hover:border-slate-300"
              )}
            >
              <div
                className={cn(
                  "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
                  scope === "whole"
                    ? "bg-[#0d737f] text-white"
                    : "bg-slate-100 text-slate-600"
                )}
              >
                <FolderOpen className="size-4" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-[#0f2942]">
                  Whole Record
                </p>
                <p className="text-xs text-slate-500">
                  Complete patient profile plus all saved data from all 7
                  clinical forms and signatures.
                </p>
              </div>
            </button>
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
              disabled={exporting}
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
