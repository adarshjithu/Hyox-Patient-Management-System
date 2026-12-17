"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import {
  CheckCircle2,
  Edit3,
  FileDown,
  FileSpreadsheet,
  Loader2,
  Save,
  ShieldAlert,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PageBreadcrumbBar } from "@/components/shared/PageBreadcrumbBar";
import {
  ControlledFormHeader,
  RevisionHistoryCard,
  type RevisionItem,
} from "@/components/forms/shared/FormSection";
import { FORM_TEMPLATE_MAP } from "@/constants/forms";
import { FORM_VALIDATION_MAP } from "@/validations";
import { apiClient, extractApiError } from "@/lib/api-client";
import { exportFormAsCsv, exportFormAsPdf } from "@/lib/form-export";
import type { FormType } from "@/types";

interface FormPageShellProps {
  mode: "create" | "view" | "edit";
  formType: FormType;
  patientId?: string | null;
  patientName?: string;
  submissionId?: string;
  submissionStatus?: "draft" | "completed";
  revision?: number;
  initialData: Record<string, unknown>;
  revisions?: RevisionItem[];
  backHref: string;
  editHref?: string;
  renderFields: (disabled: boolean) => React.ReactNode;
}

export function FormPageShell({
  mode,
  formType,
  patientId,
  patientName,
  submissionId,
  submissionStatus = "draft",
  revision = 1,
  initialData,
  revisions = [],
  backHref,
  editHref,
  renderFields,
}: FormPageShellProps) {
  const router = useRouter();
  const template = FORM_TEMPLATE_MAP[formType];
  const isReadOnly = mode === "view";
  const isAmendingFinalized = mode === "edit" && submissionStatus === "completed";

  const methods = useForm<Record<string, unknown>>({
    defaultValues: initialData,
  });

  const {
    handleSubmit,
    control,
    getValues,
    reset,
    subscribe,
    setValue,
    setError,
    clearErrors,
    formState: { isDirty },
  } = methods;

  const canAutoSave = !isReadOnly && !isAmendingFinalized;

  const [activeSubmissionId, setActiveSubmissionId] = useState<string | undefined>(
    submissionId
  );
  const [activeRevision, setActiveRevision] = useState<number>(revision);
  const [autoSaveStatus, setAutoSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [lastSavedAt, setLastSavedAt] = useState<string>("");

  const activeSubmissionIdRef = useRef<string | undefined>(submissionId);
  const activeRevisionRef = useRef<number>(revision);
  const autoSaveInFlightRef = useRef<Promise<void> | null>(null);
  const pendingAutoSaveRef = useRef(false);
  const isManualSubmittingRef = useRef(false);
  const suppressWatchRef = useRef(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [savingMode, setSavingMode] = useState<"draft" | "completed" | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [pendingNavHref, setPendingNavHref] = useState<string | null>(null);
  const [amendDialogOpen, setAmendDialogOpen] = useState(false);
  const [amendReason, setAmendReason] = useState("");
  const [pendingAmendValues, setPendingAmendValues] = useState<Record<
    string,
    unknown
  > | null>(null);

  const effectiveDate = useWatch({ control, name: "effectiveDate" }) as
    | string
    | undefined;
  const watchedAnonymous = useWatch({ control, name: "submitAnonymously" });
  const isAnonymousFeedback =
    formType === "client_feedback" && Boolean(watchedAnonymous);

  // Debounced server-side auto-save whenever any form field changes
  useEffect(() => {
    if (!canAutoSave) return;

    async function runAutoSave() {
      if (isManualSubmittingRef.current) return;

      if (autoSaveInFlightRef.current) {
        pendingAutoSaveRef.current = true;
        return;
      }

      const values = getValues();
      const parsed = FORM_VALIDATION_MAP[formType].draftSchema.safeParse(values);
      if (!parsed.success) return;

      setAutoSaveStatus("saving");

      const task = (async () => {
        try {
          const rawSession = values.sessionNumber;
          const sessionNumber =
            typeof rawSession === "string" && /^\d+$/.test(rawSession.trim())
              ? parseInt(rawSession.trim(), 10)
              : null;

          const anonymousFlag =
            formType === "client_feedback" && Boolean(values.submitAnonymously);

          if (!activeSubmissionIdRef.current) {
            const { data } = await apiClient.post<{
              _id: string;
              revision?: number;
            }>("/api/forms", {
              patientId: anonymousFlag ? null : patientId || null,
              formType,
              status: "draft",
              formData: parsed.data,
              sessionNumber,
              isAnonymous: anonymousFlag,
            });

            activeSubmissionIdRef.current = data._id;
            const nextRev = data.revision ?? 1;
            activeRevisionRef.current = nextRev;
            setActiveSubmissionId(data._id);
            setActiveRevision(nextRev);

            if (patientId && typeof window !== "undefined") {
              const nextUrl = `/records/${encodeURIComponent(
                patientId
              )}/forms/${formType}/${data._id}/edit`;
              window.history.replaceState(null, "", nextUrl);
            }
          } else {
            const { data } = await apiClient.patch<{ revision: number }>(
              `/api/forms/${activeSubmissionIdRef.current}`,
              {
                status: "draft",
                expectedRevision: activeRevisionRef.current,
                formData: parsed.data,
                sessionNumber,
              }
            );
            activeRevisionRef.current = data.revision;
            setActiveRevision(data.revision);
          }

          if (!pendingAutoSaveRef.current && !isManualSubmittingRef.current) {
            suppressWatchRef.current = true;
            reset(getValues(), { keepValues: true });
            suppressWatchRef.current = false;
          }

          setAutoSaveStatus("saved");
          setLastSavedAt(
            new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })
          );
        } catch {
          setAutoSaveStatus("error");
        } finally {
          autoSaveInFlightRef.current = null;
          if (pendingAutoSaveRef.current && !isManualSubmittingRef.current) {
            pendingAutoSaveRef.current = false;
            void runAutoSave();
          }
        }
      })();

      autoSaveInFlightRef.current = task;
      await task;
    }

    const unsubscribe = subscribe({
      formState: { values: true },
      callback: () => {
        if (suppressWatchRef.current || isManualSubmittingRef.current) return;
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
        }
        debounceTimerRef.current = setTimeout(() => {
          void runAutoSave();
        }, 1500);
      },
    });

    return () => {
      unsubscribe();
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [canAutoSave, formType, getValues, patientId, reset, subscribe]);

  // Warn on browser tab close / reload when unsaved changes exist
  useEffect(() => {
    if (isReadOnly || !isDirty) return;
    function onBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isReadOnly, isDirty]);

  function guardedNavigate(href: string) {
    if (!isReadOnly && isDirty) {
      setPendingNavHref(href);
      return;
    }
    router.push(href);
  }

  function applyZodErrors(
    issues: Array<{ path: (string | number | symbol)[]; message: string }>
  ) {
    clearErrors();
    for (const issue of issues) {
      const pathStr = issue.path.map(String).join(".");
      if (pathStr) {
        setError(pathStr, { type: "manual", message: issue.message });
      }
    }
  }

  function extractSessionNumber(values: Record<string, unknown>): number | null {
    const raw = values.sessionNumber;
    if (typeof raw === "string" && /^\d+$/.test(raw.trim())) {
      return parseInt(raw.trim(), 10);
    }
    return null;
  }

  async function submitToApi(
    targetStatus: "draft" | "completed",
    values: Record<string, unknown>,
    reasonForAmendment?: string
  ) {
    const validator = FORM_VALIDATION_MAP[formType];
    const schema =
      targetStatus === "completed"
        ? validator.completeSchema
        : validator.draftSchema;

    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      applyZodErrors(parsed.error.issues);
      const firstMessage =
        parsed.error.issues[0]?.message ||
        "Please complete all required fields before saving.";
      toast.error(firstMessage);
      return;
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    isManualSubmittingRef.current = true;
    setSavingMode(targetStatus);
    try {
      if (autoSaveInFlightRef.current) {
        await autoSaveInFlightRef.current;
      }

      const sessionNumber = extractSessionNumber(values);
      const currentSubId = activeSubmissionIdRef.current;
      const currentRev = activeRevisionRef.current;

      if (isAmendingFinalized && currentSubId) {
        await apiClient.post(`/api/forms/${currentSubId}/amend`, {
          expectedRevision: currentRev,
          reasonForAmendment,
          formData: parsed.data,
          sessionNumber,
        });
      } else if (currentSubId) {
        const { data } = await apiClient.patch<{ revision?: number }>(
          `/api/forms/${currentSubId}`,
          {
            status: targetStatus,
            expectedRevision: currentRev,
            formData: parsed.data,
            sessionNumber,
          }
        );
        if (data?.revision) {
          activeRevisionRef.current = data.revision;
          setActiveRevision(data.revision);
        }
      } else {
        const { data } = await apiClient.post<{
          _id: string;
          revision?: number;
        }>("/api/forms", {
          patientId: isAnonymousFeedback ? null : patientId || null,
          formType,
          status: targetStatus,
          formData: parsed.data,
          sessionNumber,
          isAnonymous: isAnonymousFeedback,
        });
        activeSubmissionIdRef.current = data._id;
        activeRevisionRef.current = data.revision ?? 1;
        setActiveSubmissionId(data._id);
        setActiveRevision(activeRevisionRef.current);
      }

      toast.success(
        isAmendingFinalized
          ? "Amendment saved and previous version preserved."
          : targetStatus === "draft"
            ? "Form draft saved."
            : "Form saved and completed."
      );
      setAmendDialogOpen(false);
      suppressWatchRef.current = true;
      methods.reset(values);
      suppressWatchRef.current = false;
      router.push(backHref);
      router.refresh();
    } catch (err) {
      const apiErr = extractApiError(
        err,
        "Unable to save the form. Your entered information has been retained. Please try again."
      );
      if (apiErr.details && typeof apiErr.details === "object") {
        for (const [key, msgs] of Object.entries(apiErr.details)) {
          if (Array.isArray(msgs) && msgs[0]) {
            setError(key, { type: "manual", message: msgs[0] });
          }
        }
      }
      toast.error(apiErr.message);
    } finally {
      isManualSubmittingRef.current = false;
      setSavingMode(null);
    }
  }

  function onSaveDraft() {
    void handleSubmit((values) => submitToApi("draft", values))();
  }

  function onSaveComplete() {
    void handleSubmit((values) => {
      if (isAmendingFinalized) {
        const parsed =
          FORM_VALIDATION_MAP[formType].completeSchema.safeParse(values);
        if (!parsed.success) {
          applyZodErrors(parsed.error.issues);
          toast.error(
            parsed.error.issues[0]?.message ||
              "Please complete all required fields before saving amendment."
          );
          return;
        }
        setPendingAmendValues(values);
        setAmendDialogOpen(true);
        return;
      }
      return submitToApi("completed", values);
    })();
  }

  function buildExportPayload() {
    const statusLabel = !activeSubmissionId
      ? "New Form"
      : submissionStatus === "completed"
        ? `Completed (Rev ${activeRevision})`
        : `Draft (Rev ${activeRevision})`;

    return {
      template,
      patientId: isAnonymousFeedback ? null : patientId,
      patientName: isAnonymousFeedback ? "Anonymous" : patientName,
      statusLabel,
      revision: activeRevision,
      formData: getValues(),
      revisions,
    };
  }

  function handleExportCsv() {
    exportFormAsCsv(buildExportPayload());
    toast.success("CSV exported");
  }

  async function handleExportPdf() {
    setExportingPdf(true);
    try {
      await exportFormAsPdf(buildExportPayload());
      toast.success("PDF exported");
    } catch {
      toast.error("Unable to export PDF. Please try again.");
    } finally {
      setExportingPdf(false);
    }
  }

  return (
    <FormProvider {...methods}>
      <div className="space-y-5 pb-12">
        {/* Breadcrumb Bar */}
        <PageBreadcrumbBar
          onBack={() => guardedNavigate(backHref)}
          items={[
            {
              label: "Records",
              onClick: () => guardedNavigate("/records"),
            },
            ...(patientId
              ? [
                  {
                    label: patientId,
                    onClick: () =>
                      guardedNavigate(`/records/${encodeURIComponent(patientId)}`),
                  },
                ]
              : []),
            { label: template.formTitle },
          ]}
        />

        {/* Patient Summary & Action Card */}
        <div className="rounded-xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden">
          <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e3f4f2] text-[#0d737f]">
                <User className="size-5" />
              </div>
              <div className="min-w-0">
                {patientId && !isAnonymousFeedback ? (
                  <>
                    <p className="text-base font-bold text-[#0f2942] leading-snug truncate">
                      {patientName || "Unnamed Patient – Draft"}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Patient ID: {patientId}
                    </p>
                  </>
                ) : (
                  <p className="text-sm font-semibold text-[#0f2942]">
                    {isAnonymousFeedback
                      ? "Anonymous Feedback (Not linked to patient record)"
                      : "Unlinked Submission"}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center shrink-0">
              <StatusBadge
                variant={
                  !activeSubmissionId
                    ? "not_started"
                    : submissionStatus === "completed"
                      ? "completed"
                      : "draft"
                }
                label={
                  !activeSubmissionId
                    ? "New Form"
                    : submissionStatus === "completed"
                      ? `Completed · Rev ${activeRevision}`
                      : `Draft · Rev ${activeRevision}`
                }
              />
            </div>
          </div>

          <div className="border-t border-slate-100 px-5 py-3 flex flex-wrap items-center justify-end gap-2.5 bg-slate-50/30">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 px-3.5 bg-white"
              onClick={handleExportCsv}
            >
              <FileSpreadsheet className="size-3.5 text-[#0d737f]" />
              <span>Export CSV</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 px-3.5 bg-white"
              disabled={exportingPdf}
              onClick={() => void handleExportPdf()}
            >
              {exportingPdf ? (
                <Loader2 className="size-3.5 animate-spin text-[#0f2942]" />
              ) : (
                <FileDown className="size-3.5 text-[#0f2942]" />
              )}
              <span>{exportingPdf ? "Exporting..." : "Export PDF"}</span>
            </Button>
            {isReadOnly && editHref && (
              <Link href={editHref}>
                <Button size="sm" className="h-8 px-3.5">
                  <Edit3 className="size-3.5" />
                  <span>
                    {submissionStatus === "completed"
                      ? "Amend Form"
                      : "Edit Form"}
                  </span>
                </Button>
              </Link>
            )}
          </div>
        </div>

        {isAmendingFinalized && (
          <div className="rounded-md border border-amber-200 bg-amber-50 p-3 flex items-start gap-2.5 text-xs text-amber-900">
            <ShieldAlert className="size-4 shrink-0 mt-0.5 text-amber-700" />
            <div>
              <p className="font-semibold">Amending Finalized Clinical Record</p>
              <p>
                This form has already been completed/signed (Revision {revision}).
                Saving changes will preserve the previous signed version in the
                revision history and require a documented reason for amendment.
              </p>
            </div>
          </div>
        )}

        {/* Controlled Form Header */}
        <ControlledFormHeader
          template={template}
          effectiveDate={effectiveDate}
          onEffectiveDateChange={(val) =>
            setValue("effectiveDate", val, { shouldDirty: true })
          }
          disabled={isReadOnly}
        />

        {/* Form Body */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
          }}
          className="space-y-5"
        >
          {renderFields(isReadOnly)}

          {/* Bottom Sticky / Clean Action Bar */}
          {!isReadOnly && (
            <div className="sticky bottom-3 z-10 rounded-lg border border-slate-200 bg-white/95 backdrop-blur p-3 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-slate-500">
                {autoSaveStatus === "saving" ? (
                  <span className="inline-flex items-center gap-1.5 text-[#0e6f85] font-medium">
                    <Loader2 className="size-3 animate-spin" />
                    <span>Saving draft automatically...</span>
                  </span>
                ) : autoSaveStatus === "error" ? (
                  <span className="text-amber-700 font-medium">
                    Auto-save paused (check connection) · Unsaved changes retained
                  </span>
                ) : isDirty ? (
                  <span className="text-amber-700 font-medium">
                    Unsaved changes{canAutoSave ? " (auto-saving...)" : ""}
                  </span>
                ) : autoSaveStatus === "saved" && lastSavedAt ? (
                  <span className="text-teal-700 font-medium">
                    Draft auto-saved at {lastSavedAt}
                  </span>
                ) : (
                  <span>All changes saved</span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={savingMode !== null}
                  onClick={() => guardedNavigate(backHref)}
                >
                  Cancel
                </Button>

                {!isAmendingFinalized && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={savingMode !== null}
                    onClick={onSaveDraft}
                  >
                    {savingMode === "draft" ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Save className="size-4" />
                    )}
                    <span>
                      {savingMode === "draft" ? "Saving Draft..." : "Save Draft"}
                    </span>
                  </Button>
                )}

                <Button
                  type="button"
                  size="sm"
                  disabled={savingMode !== null}
                  onClick={onSaveComplete}
                >
                  {savingMode === "completed" ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="size-4" />
                  )}
                  <span>
                    {savingMode === "completed"
                      ? "Saving..."
                      : isAmendingFinalized
                        ? "Save Amendment"
                        : "Save Form"}
                  </span>
                </Button>
              </div>
            </div>
          )}
        </form>

        {/* Revision History */}
        <RevisionHistoryCard
          revisions={revisions}
          currentRevision={revision}
        />

        {/* Unsaved Changes Confirmation Dialog */}
        <AlertDialog
          open={pendingNavHref !== null}
          onOpenChange={(open) => {
            if (!open) setPendingNavHref(null);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Unsaved Form Changes</AlertDialogTitle>
              <AlertDialogDescription>
                You have unsaved changes in this form. If you leave now, your
                unsaved edits will be lost.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Stay on Form</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => {
                  const target = pendingNavHref;
                  setPendingNavHref(null);
                  if (target) router.push(target);
                }}
              >
                Discard & Leave
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Amendment Reason Dialog */}
        <Dialog open={amendDialogOpen} onOpenChange={setAmendDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Record Amendment Reason</DialogTitle>
              <DialogDescription>
                Finalized clinical records require an audit reason before saving an
                amendment. Revision {revision} will be archived.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="amend-reason">
                Reason for Amendment <span className="text-red-600">*</span>
              </Label>
              <Textarea
                id="amend-reason"
                rows={3}
                value={amendReason}
                onChange={(e) => setAmendReason(e.target.value)}
                placeholder="Describe what was corrected or updated and why..."
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAmendDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={
                  savingMode !== null || amendReason.trim().length < 5
                }
                onClick={() => {
                  if (pendingAmendValues) {
                    submitToApi(
                      "completed",
                      pendingAmendValues,
                      amendReason.trim()
                    );
                  }
                }}
              >
                {savingMode === "completed"
                  ? "Saving Amendment..."
                  : "Confirm & Save Amendment"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </FormProvider>
  );
}
