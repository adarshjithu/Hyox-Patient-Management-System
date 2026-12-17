"use client";

import { useFormContext } from "react-hook-form";
import { FormSection } from "@/components/forms/shared/FormSection";
import {
  RadioOptionsField,
  SignatureField,
  TextField,
} from "@/components/forms/shared/FormControls";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  DAILY_DECLARATION_DECISIONS,
  DAILY_HEALTH_QUESTIONS,
} from "@/validations/daily-health-declaration";

export function DailyHealthDeclarationForm({ disabled }: { disabled: boolean }) {
  const {
    watch,
    setValue,
    register,
    formState: { errors },
  } = useFormContext();

  const questionErrors = (errors.questions || {}) as Record<
    string,
    { answer?: { message?: string } }
  >;

  return (
    <div className="space-y-5">
      <FormSection title="Client & Session Details">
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
            name="dateAndScheduledTime"
            label="Date and scheduled time"
            type="datetime-local"
            required
            disabled={disabled}
          />
        </div>
      </FormSection>

      <FormSection title="Since your last session or within the previous 24 hours">
        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-sm border-collapse min-w-[660px]">
            <thead>
              <tr className="bg-[#0f2d46] text-white text-xs">
                <th className="text-left px-3 py-2 font-semibold">Question</th>
                <th className="text-center px-3 py-2 font-semibold w-28">
                  Yes / No
                </th>
                <th className="text-left px-3 py-2 font-semibold w-64">
                  Details
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {DAILY_HEALTH_QUESTIONS.map((item, idx) => {
                const answerPath = `questions.${item.key}.answer`;
                const detailsPath = `questions.${item.key}.details`;
                const val = (watch(answerPath) as string) || "";
                const err = questionErrors[item.key]?.answer?.message;

                return (
                  <tr
                    key={item.key}
                    className={idx % 2 === 1 ? "bg-slate-50/70" : "bg-white"}
                  >
                    <td className="px-3 py-2.5 text-slate-800 align-top">
                      <div>{item.question}</div>
                      {err && <p className="text-xs text-red-600 mt-1">{err}</p>}
                    </td>
                    <td className="px-3 py-2.5 align-top">
                      <RadioGroup
                        value={val}
                        disabled={disabled}
                        onValueChange={(next) =>
                          setValue(answerPath, String(next ?? ""), {
                            shouldDirty: true,
                          })
                        }
                        className="flex items-center justify-center gap-3"
                      >
                        <label className="flex items-center gap-1 text-xs cursor-pointer">
                          <RadioGroupItem value="Yes" disabled={disabled} />
                          <span>Yes</span>
                        </label>
                        <label className="flex items-center gap-1 text-xs cursor-pointer">
                          <RadioGroupItem value="No" disabled={disabled} />
                          <span>No</span>
                        </label>
                      </RadioGroup>
                    </td>
                    <td className="px-3 py-2 align-top">
                      <Input
                        disabled={disabled}
                        placeholder="Specify if Yes..."
                        className="h-8 text-xs bg-white disabled:bg-slate-50"
                        {...register(detailsPath)}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </FormSection>

      <FormSection title="Client confirmation">
        <p className="text-sm text-slate-700 leading-relaxed">
          I confirm that the answers above are accurate and that I have removed
          or declared all prohibited or questionable items.
        </p>

        <SignatureField
          name="clientInitialsOrSignature"
          label="Client initials or signature"
          defaultRole="Client"
          required
          disabled={disabled}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <TextField
            name="reviewedByStaff"
            label="Reviewed by staff"
            required
            disabled={disabled}
          />
          <TextField
            name="escalatedToClinicianIfRequired"
            label="Escalated to clinician if required"
            disabled={disabled}
          />
          <TextField
            name="time"
            label="Time"
            type="time"
            required
            disabled={disabled}
          />
        </div>
      </FormSection>

      <FormSection title="Decision">
        <RadioOptionsField
          name="decision"
          options={DAILY_DECLARATION_DECISIONS}
          layout="column"
          required
          disabled={disabled}
        />
      </FormSection>
    </div>
  );
}
