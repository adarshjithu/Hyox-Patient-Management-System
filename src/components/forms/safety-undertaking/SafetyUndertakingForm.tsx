"use client";

import { FormSection } from "@/components/forms/shared/FormSection";
import {
  CheckboxField,
  SignatureField,
  TextField,
} from "@/components/forms/shared/FormControls";
import { SAFETY_UNDERTAKING_ITEMS } from "@/validations/safety-undertaking";

export function SafetyUndertakingForm({ disabled }: { disabled: boolean }) {
  return (
    <div className="space-y-5">
      <FormSection title="Client details">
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
            name="plannedFirstSessionDate"
            label="Planned first session date"
            type="date"
            required
            disabled={disabled}
          />
        </div>
      </FormSection>

      <FormSection title="My safety undertaking">
        <div className="space-y-3">
          {SAFETY_UNDERTAKING_ITEMS.map((item) => (
            <CheckboxField
              key={item.key}
              name={`undertakings.${item.key}`}
              label={item.label}
              disabled={disabled}
            />
          ))}
        </div>
      </FormSection>

      <FormSection title="Acknowledgement">
        <p className="text-sm text-slate-700 leading-relaxed">
          The pre-entry requirements were explained to me. I had the opportunity
          to ask questions and agree to follow the instructions for every HBOT
          session.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <SignatureField
            name="clientOrRepresentativeSignature"
            label="Client or representative"
            defaultRole="Client / Representative"
            required
            disabled={disabled}
          />
          <SignatureField
            name="staffMemberOrientationSignature"
            label="Staff member providing orientation"
            defaultRole="Clinical / Orientation Staff"
            required
            disabled={disabled}
          />
        </div>

        <div className="max-w-xs">
          <TextField
            name="dateAndTime"
            label="Date and time"
            type="datetime-local"
            required
            disabled={disabled}
          />
        </div>
      </FormSection>
    </div>
  );
}
