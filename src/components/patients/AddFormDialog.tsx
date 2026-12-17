"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FilePlus2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { WorkspaceFormOverview } from "@/services/record.service";

export function AddFormDialog({
  patientId,
  forms,
}: {
  patientId: string;
  forms: WorkspaceFormOverview[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const availableForms = forms.filter(
    (f) => f.repeatable || f.submissionCount === 0
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm">
            <FilePlus2 className="size-4" />
            <span>Add Form</span>
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add New Form Submission</DialogTitle>
          <DialogDescription>
            Select an applicable clinical form to create a new submission for{" "}
            <span className="font-semibold text-[#0f2942]">{patientId}</span>.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {availableForms.length === 0 ? (
            <p className="text-xs text-slate-600 py-3">
              All non-repeatable forms have already been started. Use the form
              cards below to view or edit existing submissions.
            </p>
          ) : (
            availableForms.map((form) => (
              <button
                key={form.formType}
                type="button"
                onClick={() => {
                  setOpen(false);
                  router.push(
                    `/records/${encodeURIComponent(patientId)}/forms/${
                      form.formType
                    }/new`
                  );
                }}
                className="w-full text-left rounded-md border border-slate-200 p-3 hover:border-[#0e6f85] hover:bg-slate-50 transition-colors flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#0f2942] truncate">
                    {form.formTitle}
                  </p>
                  <p className="text-xs text-slate-500">
                    {form.formCode}
                    {form.repeatable
                      ? ` · Repeatable (${form.submissionCount} saved)`
                      : ""}
                  </p>
                </div>
                <span className="text-xs font-medium text-[#0e6f85] shrink-0">
                  Open →
                </span>
              </button>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
