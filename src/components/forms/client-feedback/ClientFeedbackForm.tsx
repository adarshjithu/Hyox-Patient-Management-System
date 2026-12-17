"use client";

import { useFormContext } from "react-hook-form";
import { FormSection } from "@/components/forms/shared/FormSection";
import {
  CheckboxField,
  RadioOptionsField,
  TextField,
  TextareaField,
} from "@/components/forms/shared/FormControls";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  EXPERIENCE_STATEMENTS,
  FEEDBACK_CHANGES_OPTIONS,
} from "@/validations/client-feedback";

const RATING_CHOICES = ["1", "2", "3", "4", "5", "NA"] as const;
const NPS_CHOICES = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"] as const;

export function ClientFeedbackForm({ disabled }: { disabled: boolean }) {
  const {
    watch,
    setValue,
    formState: { errors },
  } = useFormContext();
  const isAnonymous = Boolean(watch("submitAnonymously"));
  const npsScore = (watch("npsScore") as string) || "";

  return (
    <div className="space-y-5">
      {/* Section 1: About your experience */}
      <FormSection number={1} title="About your experience">
        <div className="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-1">
          <CheckboxField
            name="submitAnonymously"
            label="Submit anonymously (do not link this feedback to any identifiable patient record)"
            disabled={disabled}
          />
          <p className="text-[11px] text-slate-500 pl-6">
            You may complete this form anonymously. Anonymous submissions are
            stored without a patient reference or client name.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField
            name="nameOptional"
            label="Name optional"
            disabled={disabled || isAnonymous}
            placeholder={isAnonymous ? "Omitted (anonymous submission)" : "Optional"}
          />
          <TextField
            name="dateOfFeedback"
            label="Date of feedback"
            type="date"
            disabled={disabled}
          />
          <TextField
            name="pemaProgrammeOrPackage"
            label="PEMA programme or package"
            disabled={disabled}
          />
          <TextField
            name="sessionsCompleted"
            label="Sessions completed"
            disabled={disabled}
          />
          <TextField
            name="firstHbotSessionDate"
            label="First HBOT session date"
            type="date"
            disabled={disabled}
          />
          <TextField
            name="mostRecentHbotSessionDate"
            label="Most recent HBOT session date"
            type="date"
            disabled={disabled}
          />
        </div>
      </FormSection>

      {/* Section 2: Please rate your experience */}
      <FormSection
        number={2}
        title="Please rate your experience"
        subtitle="Mark one response for each statement: 1 Poor · 2 Fair · 3 Good · 4 Very good · 5 Excellent · N A Not applicable"
      >
        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-sm border-collapse min-w-[660px]">
            <thead>
              <tr className="bg-[#0f2d46] text-white text-xs">
                <th className="text-left px-3 py-2 font-semibold">
                  Experience statement
                </th>
                <th className="text-center px-2 py-2 font-semibold w-12">1</th>
                <th className="text-center px-2 py-2 font-semibold w-12">2</th>
                <th className="text-center px-2 py-2 font-semibold w-12">3</th>
                <th className="text-center px-2 py-2 font-semibold w-12">4</th>
                <th className="text-center px-2 py-2 font-semibold w-12">5</th>
                <th className="text-center px-2 py-2 font-semibold w-14">N A</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {EXPERIENCE_STATEMENTS.map((item, idx) => {
                const path = `ratings.${item.key}`;
                const val = (watch(path) as string) || "";

                return (
                  <tr
                    key={item.key}
                    className={idx % 2 === 1 ? "bg-slate-50/70" : "bg-white"}
                  >
                    <td className="px-3 py-2.5 text-slate-800">
                      {item.statement}
                    </td>
                    {RATING_CHOICES.map((choice) => (
                      <td key={choice} className="text-center px-2 py-2.5">
                        <input
                          type="radio"
                          name={path}
                          value={choice}
                          checked={val === choice}
                          disabled={disabled}
                          aria-label={`${item.statement} - ${choice}`}
                          onChange={() =>
                            setValue(path, choice, { shouldDirty: true })
                          }
                          className="h-4 w-4 accent-[#0f2d46] cursor-pointer disabled:cursor-default"
                        />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {errors.ratings && (
          <p className="text-xs text-red-600">
            {String((errors.ratings as { message?: string }).message || "")}
          </p>
        )}
      </FormSection>

      {/* Section 3: Changes you noticed if any */}
      <FormSection
        number={3}
        title="Changes you noticed if any"
        subtitle="Please mark any changes you noticed during or after your course of sessions. This is your personal experience and not a clinical assessment."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {FEEDBACK_CHANGES_OPTIONS.map((opt) => (
            <CheckboxField
              key={opt.key}
              name={`changesNoticed.${opt.key}`}
              label={opt.label}
              disabled={disabled}
            />
          ))}
        </div>
        <TextField
          name="changesOtherText"
          label="Other (please specify)"
          disabled={disabled}
        />
      </FormSection>

      {/* Section 4: Comfort and follow up */}
      <FormSection number={4} title="Comfort and follow up">
        <div className="space-y-4">
          <div className="space-y-2">
            <RadioOptionsField
              name="experiencedDiscomfort"
              label="Did you experience ear or sinus pressure, anxiety, unusual fatigue or any other discomfort?"
              options={["No", "Yes"]}
              disabled={disabled}
            />
            <TextareaField
              name="discomfortDescription"
              label="If Yes, please describe"
              disabled={disabled}
              rows={2}
            />
          </div>

          <RadioOptionsField
            name="teamRespondedAppropriately"
            label="If you reported discomfort, did the team respond appropriately?"
            options={["Yes", "Partly", "No", "Not applicable"]}
            disabled={disabled}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <RadioOptionsField
              name="wantTeamToContact"
              label="Would you like a member of the PEMA or HYOX team to contact you?"
              options={["No", "Yes"]}
              disabled={disabled}
            />
            <RadioOptionsField
              name="preferredContactMethod"
              label="Preferred method"
              options={["Phone", "WhatsApp", "Email"]}
              disabled={disabled}
            />
          </div>
        </div>
      </FormSection>

      {/* Section 5: Your overall view */}
      <FormSection number={5} title="Your overall view">
        <div className="space-y-2">
          <Label className="text-xs font-medium text-slate-700">
            How likely are you to recommend the PEMA Hyperbaric Oxygen experience
            to someone for whom it is clinically appropriate? (0–10)
          </Label>
          <RadioGroup
            value={npsScore}
            disabled={disabled}
            onValueChange={(next) =>
              setValue("npsScore", String(next ?? ""), { shouldDirty: true })
            }
            className="flex flex-wrap items-center gap-3 pt-1"
          >
            {NPS_CHOICES.map((num) => (
              <label
                key={num}
                className="flex items-center gap-1.5 text-xs font-medium text-slate-800 border border-slate-200 rounded px-2.5 py-1.5 bg-white cursor-pointer"
              >
                <RadioGroupItem value={num} disabled={disabled} />
                <span>{num}</span>
              </label>
            ))}
          </RadioGroup>
        </div>

        <TextareaField
          name="mostValuableAndImprove"
          label="What was most valuable, and what could we improve?"
          disabled={disabled}
          rows={2}
        />
        <TextareaField
          name="makeEasierToContinue"
          label="What would make it easier to continue or complete your recommended sessions?"
          disabled={disabled}
          rows={2}
        />
      </FormSection>

      {/* Section 6: Permission to use your comments */}
      <FormSection number={6} title="Permission to use your comments">
        <RadioOptionsField
          name="permissionToUseComments"
          label="May PEMA and HYOX use your written comments anonymously for service improvement and communication?"
          options={["Yes", "No"]}
          disabled={disabled}
        />
      </FormSection>

      {/* Section 7: For team use only */}
      <FormSection number={7} title="For team use only">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField
            name="receivedBy"
            label="Received by"
            disabled={disabled}
          />
          <TextField
            name="receivedDate"
            label="Date"
            type="date"
            disabled={disabled}
          />
          <TextareaField
            name="followUpOwnerAndAction"
            label="Follow up owner and action"
            disabled={disabled}
            rows={2}
          />
          <TextField name="closed" label="Closed" disabled={disabled} />
        </div>
      </FormSection>
    </div>
  );
}
