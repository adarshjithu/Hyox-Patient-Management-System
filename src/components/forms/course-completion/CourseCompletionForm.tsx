"use client";

import { useFormContext } from "react-hook-form";
import { FormSection } from "@/components/forms/shared/FormSection";
import {
  CheckboxField,
  RadioOptionsField,
  SignatureField,
  TextField,
  TextareaField,
} from "@/components/forms/shared/FormControls";
import {
  CLIENT_EXPERIENCE_OPTIONS,
  COURSE_STATUS_OPTIONS,
  FINAL_PLAN_OPTIONS,
} from "@/validations/course-completion";

export function CourseCompletionForm({ disabled }: { disabled: boolean }) {
  const {
    formState: { errors },
  } = useFormContext();

  return (
    <div className="space-y-5">
      <FormSection title="Client and programme information">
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
            name="pemaProgram"
            label="PEMA program"
            disabled={disabled}
          />
          <TextField
            name="hbotIndicationOrObjective"
            label="HBOT indication or objective"
            disabled={disabled}
          />
          <TextField
            name="prescribedSessions"
            label="Prescribed sessions"
            type="number"
            disabled={disabled}
          />
          <TextField
            name="completedSessions"
            label="Completed sessions"
            type="number"
            disabled={disabled}
          />
          <TextField
            name="courseStartDate"
            label="Course start date"
            type="date"
            disabled={disabled}
          />
          <TextField
            name="courseCompletionOrDiscontinuationDate"
            label="Course completion or discontinuation date"
            type="date"
            required
            disabled={disabled}
          />
        </div>
      </FormSection>

      <FormSection title="Course status">
        <RadioOptionsField
          name="courseStatus"
          options={COURSE_STATUS_OPTIONS}
          layout="column"
          required
          disabled={disabled}
        />
      </FormSection>

      <FormSection title="Client reported experience">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {CLIENT_EXPERIENCE_OPTIONS.map((opt) => (
            <CheckboxField
              key={opt.key}
              name={`clientReportedExperience.${opt.key}`}
              label={opt.label}
              disabled={disabled}
            />
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
          <TextareaField
            name="changesThatMatteredMost"
            label="Changes that mattered most to the client"
            disabled={disabled}
            rows={2}
          />
          <TextareaField
            name="symptomsDiscomfortOrComplications"
            label="Symptoms discomfort or complications during the course"
            disabled={disabled}
            rows={2}
          />
          <TextareaField
            name="clientConcernsOrUnresolvedQuestions"
            label="Client concerns or unresolved questions"
            disabled={disabled}
            rows={2}
          />
          <TextareaField
            name="clientAbilityToContinuePemaProgram"
            label="Client's ability to continue the wider PEMA program"
            disabled={disabled}
            rows={2}
          />
        </div>
      </FormSection>

      <FormSection title="Clinical and programme review">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextareaField
            name="objectiveFindingsOrClinicalResponse"
            label="Objective findings or clinical response"
            disabled={disabled}
            rows={2}
          />
          <TextareaField
            name="protocolChangesMadeDuringCourse"
            label="Protocol changes made during the course"
            disabled={disabled}
            rows={2}
          />
          <TextareaField
            name="recommendedFurtherHbotIfAny"
            label="Recommended further HBOT if any"
            disabled={disabled}
            rows={2}
          />
          <TextareaField
            name="requiredMedicalReviewOrReferral"
            label="Required medical review or referral"
            disabled={disabled}
            rows={2}
          />
          <TextareaField
            name="integrationWithPemaTherapiesOrProgram"
            label="Integration with PEMA therapies or program"
            disabled={disabled}
            rows={2}
          />
          <TextareaField
            name="followUpDateAndResponsiblePerson"
            label="Follow-up date and responsible person"
            disabled={disabled}
            rows={2}
          />
        </div>
      </FormSection>

      <FormSection title="Final plan">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {FINAL_PLAN_OPTIONS.map((opt) => (
            <CheckboxField
              key={opt.key}
              name={`finalPlan.${opt.key}`}
              label={opt.label}
              disabled={disabled}
            />
          ))}
        </div>
        {errors.finalPlan && (
          <p className="text-xs text-red-600">
            {String((errors.finalPlan as { message?: string }).message || "")}
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-100">
          <SignatureField
            name="clientOrRepresentativeSignature"
            label="Client or representative"
            defaultRole="Client / Representative"
            disabled={disabled}
          />
          <SignatureField
            name="authorizedClinicianSignature"
            label="Authorized clinician"
            defaultRole="Authorized Clinician"
            required
            disabled={disabled}
          />
          <SignatureField
            name="pemaProgramRepresentativeSignature"
            label="PEMA program representative"
            defaultRole="PEMA Program Representative"
            disabled={disabled}
          />
        </div>

        <div className="max-w-xs">
          <TextField
            name="date"
            label="Date"
            type="date"
            required
            disabled={disabled}
          />
        </div>
      </FormSection>
    </div>
  );
}
