"use client";

import { FormSection } from "@/components/forms/shared/FormSection";
import {
  CheckboxField,
  RadioOptionsField,
  SignatureField,
  TextField,
  TextareaField,
} from "@/components/forms/shared/FormControls";
import {
  CLIENT_CONSENT_ITEMS,
  MATERIAL_RISKS_LIST,
} from "@/validations/informed-consent";

export function InformedConsentForm({ disabled }: { disabled: boolean }) {
  return (
    <div className="space-y-5">
      <FormSection title="Client and prescribed course">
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
            name="treatingClinician"
            label="Treating clinician"
            required
            disabled={disabled}
          />
          <TextField
            name="clinicalIndicationOrProgramObjective"
            label="Clinical indication or program objective"
            required
            disabled={disabled}
          />
          <TextField
            name="proposedPressureAndSessionDuration"
            label="Proposed pressure and session duration"
            required
            disabled={disabled}
          />
          <TextField
            name="plannedNumberAndFrequencyOfSessions"
            label="Planned number and frequency of sessions"
            required
            disabled={disabled}
          />
        </div>
      </FormSection>

      <FormSection title="About the procedure">
        <p className="text-sm text-slate-700 leading-relaxed">
          Hyperbaric Oxygen Therapy involves breathing medical oxygen inside a
          chamber pressurised above normal atmospheric pressure. The chamber is
          compressed and decompressed gradually. Staff will communicate with and
          monitor me throughout the session. My protocol may be adjusted, paused
          or stopped when clinically or operationally necessary.
        </p>
      </FormSection>

      <FormSection title="Potential benefits and limits">
        <p className="text-sm text-slate-700 leading-relaxed">
          The expected purpose and potential benefit depend on my individual
          condition and prescribed programme. No specific outcome has been
          guaranteed. I understand that benefit may be incomplete, may require
          multiple sessions and may not occur.
        </p>
      </FormSection>

      <FormSection title="Material risks and possible discomforts discussed">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {MATERIAL_RISKS_LIST.map((item) => (
            <CheckboxField
              key={item.key}
              name={`materialRisksDiscussed.${item.key}`}
              label={item.label}
              disabled={disabled}
            />
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
          <TextareaField
            name="individualRisksOrPrecautionsExplained"
            label="Individual risks or precautions explained"
            disabled={disabled}
            rows={2}
          />
          <TextareaField
            name="reasonableAlternativesDiscussed"
            label="Reasonable alternatives discussed"
            disabled={disabled}
            rows={2}
          />
        </div>
      </FormSection>

      <FormSection title="Client acknowledgement and consent">
        <div className="space-y-3">
          {CLIENT_CONSENT_ITEMS.map((item) => (
            <CheckboxField
              key={item.key}
              name={`clientAcknowledgements.${item.key}`}
              label={item.label}
              disabled={disabled}
            />
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-100">
          <SignatureField
            name="clientOrRepresentativeSignature"
            label="Client or authorised representative"
            defaultRole="Client / Representative"
            required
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
            name="witnessSignature"
            label="Witness"
            defaultRole="Witness"
            disabled={disabled}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end pt-2">
          <TextField
            name="dateAndTime"
            label="Date and time"
            type="datetime-local"
            required
            disabled={disabled}
          />
          <RadioOptionsField
            name="interpreterUsed"
            label="Interpreter used"
            options={["No", "Yes"]}
            required
            disabled={disabled}
          />
          <TextField
            name="interpreterLanguage"
            label="Language"
            disabled={disabled}
          />
        </div>

        <SignatureField
          name="interpreterNameAndSignature"
          label="Interpreter name and signature (if applicable)"
          defaultRole="Interpreter"
          disabled={disabled}
        />
      </FormSection>
    </div>
  );
}
