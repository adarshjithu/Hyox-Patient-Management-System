"use client";

import { FormPageShell } from "@/components/forms/shared/FormPageShell";
import type { RevisionItem } from "@/components/forms/shared/FormSection";
import { InitialAssessmentForm } from "@/components/forms/initial-assessment/InitialAssessmentForm";
import { InformedConsentForm } from "@/components/forms/informed-consent/InformedConsentForm";
import { SafetyUndertakingForm } from "@/components/forms/safety-undertaking/SafetyUndertakingForm";
import { DailyHealthDeclarationForm } from "@/components/forms/daily-health-declaration/DailyHealthDeclarationForm";
import { SessionTreatmentForm } from "@/components/forms/session-treatment/SessionTreatmentForm";
import { CourseCompletionForm } from "@/components/forms/course-completion/CourseCompletionForm";
import { ClientFeedbackForm } from "@/components/forms/client-feedback/ClientFeedbackForm";
import type { FormType } from "@/types";

interface FormRendererProps {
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
}

export function FormRenderer(props: FormRendererProps) {
  return (
    <FormPageShell
      {...props}
      renderFields={(disabled) => {
        switch (props.formType) {
          case "initial_assessment":
            return (
              <InitialAssessmentForm
                disabled={disabled}
                patientId={props.patientId}
              />
            );
          case "informed_consent":
            return <InformedConsentForm disabled={disabled} />;
          case "safety_undertaking":
            return <SafetyUndertakingForm disabled={disabled} />;
          case "daily_health_declaration":
            return <DailyHealthDeclarationForm disabled={disabled} />;
          case "session_treatment":
            return <SessionTreatmentForm disabled={disabled} />;
          case "course_completion":
            return <CourseCompletionForm disabled={disabled} />;
          case "client_feedback":
            return <ClientFeedbackForm disabled={disabled} />;
        }
      }}
    />
  );
}
