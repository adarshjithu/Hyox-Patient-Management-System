"use client";

import { useFormContext } from "react-hook-form";
import { FormSection } from "@/components/forms/shared/FormSection";
import {
  CheckboxField,
  SignatureField,
  TextField,
  TextareaField,
} from "@/components/forms/shared/FormControls";
import { Input } from "@/components/ui/input";
import {
  MONITORING_PARAMETERS,
  SESSION_RESPONSE_OPTIONS,
} from "@/validations/session-treatment";

export function SessionTreatmentForm({ disabled }: { disabled: boolean }) {
  const { register } = useFormContext();

  return (
    <div className="space-y-5">
      <FormSection title="Client & Session Information">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField
            name="clientName"
            label="Client name"
            required
            disabled={disabled}
          />
          <TextField
            name="pemaRegistrationNumber"
            label="PEMA registration number"
            disabled={disabled}
          />
          <TextField
            name="sessionNumber"
            label="Session number"
            type="number"
            required
            disabled={disabled}
            placeholder="e.g. 1"
          />
          <TextField
            name="dateAndSessionNumber"
            label="Date and session number"
            disabled={disabled}
            placeholder="e.g. 03 Dec 2026 - Session 01"
          />
          <TextField
            name="chamberIdentification"
            label="Chamber identification"
            required
            disabled={disabled}
          />
          <TextField
            name="clinicalIndicationOrProgramObjective"
            label="Clinical indication or program objective"
            disabled={disabled}
          />
          <TextField
            name="supervisingClinician"
            label="Supervising clinician"
            disabled={disabled}
            className="md:col-span-2"
          />
        </div>
      </FormSection>

      <FormSection title="Prescription and delivered treatment">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField
            name="prescribedPressureAta"
            label="Prescribed pressure ATA"
            required
            disabled={disabled}
          />
          <TextField
            name="deliveredPressureAta"
            label="Delivered pressure ATA"
            required
            disabled={disabled}
          />
          <TextField
            name="prescribedOxygenTime"
            label="Prescribed oxygen time"
            disabled={disabled}
          />
          <TextField
            name="deliveredOxygenTime"
            label="Delivered oxygen time"
            disabled={disabled}
          />
          <TextField
            name="compressionStartAndTargetTime"
            label="Compression start and target time"
            disabled={disabled}
          />
          <TextField
            name="decompressionStartAndCompletionTime"
            label="Decompression start and completion time"
            disabled={disabled}
          />
          <TextField
            name="airBreaksIfPrescribed"
            label="Air breaks if prescribed"
            disabled={disabled}
          />
          <TextareaField
            name="reasonForAnyVariance"
            label="Reason for any variance"
            disabled={disabled}
            rows={2}
          />
        </div>
      </FormSection>

      <FormSection title="Monitoring">
        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-sm border-collapse min-w-[640px]">
            <thead>
              <tr className="bg-[#0f2d46] text-white text-xs">
                <th className="text-left px-3 py-2 font-semibold w-52">
                  Parameter
                </th>
                <th className="text-left px-3 py-2 font-semibold">
                  Before session
                </th>
                <th className="text-left px-3 py-2 font-semibold">
                  After session
                </th>
                <th className="text-left px-3 py-2 font-semibold">Comment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {MONITORING_PARAMETERS.map((param, idx) => (
                <tr
                  key={param.key}
                  className={idx % 2 === 1 ? "bg-slate-50/70" : "bg-white"}
                >
                  <td className="px-3 py-2.5 font-medium text-[#0f2942]">
                    {param.label}
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      disabled={disabled}
                      className="h-8 text-xs bg-white disabled:bg-slate-50"
                      {...register(`monitoring.${param.key}.beforeSession`)}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      disabled={disabled}
                      className="h-8 text-xs bg-white disabled:bg-slate-50"
                      {...register(`monitoring.${param.key}.afterSession`)}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      disabled={disabled}
                      className="h-8 text-xs bg-white disabled:bg-slate-50"
                      {...register(`monitoring.${param.key}.comment`)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </FormSection>

      <FormSection title="Session response">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {SESSION_RESPONSE_OPTIONS.map((opt) => (
            <CheckboxField
              key={opt.key}
              name={`sessionResponse.${opt.key}`}
              label={opt.label}
              disabled={disabled}
            />
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
          <TextareaField
            name="clientToleranceAndObservations"
            label="Client tolerance and observations"
            disabled={disabled}
            rows={2}
          />
          <TextareaField
            name="interventionOrEscalation"
            label="Intervention or escalation"
            disabled={disabled}
            rows={2}
          />
          <TextareaField
            name="postSessionInstructions"
            label="Post-session instructions"
            disabled={disabled}
            rows={2}
          />
          <TextareaField
            name="followUpRequiredBeforeNextSession"
            label="Follow-up required before next session"
            disabled={disabled}
            rows={2}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
          <SignatureField
            name="hbotTechnicianSignature"
            label="HBOT technician"
            defaultRole="HBOT Technician"
            required
            disabled={disabled}
          />
          <SignatureField
            name="supervisingClinicianOrReviewerSignature"
            label="Supervising clinician or authorized reviewer"
            defaultRole="Supervising Clinician / Reviewer"
            disabled={disabled}
          />
        </div>

        <div className="max-w-xs">
          <TextField
            name="completionTime"
            label="Completion time"
            type="datetime-local"
            required
            disabled={disabled}
          />
        </div>
      </FormSection>
    </div>
  );
}
