import type { FormTemplateMeta, FormType } from "@/types";

export const FORM_TEMPLATES: FormTemplateMeta[] = [
  {
    order: 1,
    formType: "initial_assessment",
    formCode: "HYOX-PEMA-HBOT-F01",
    formTitle: "Initial Medical Assessment for Hyperbaric Oxygen Therapy",
    subtitle: "Pre HBOT Medical Evaluation Form",
    formVersion: "1.0",
    repeatable: false,
    clinicalApprovalRequired: false,
    timingNote:
      "Initial medical evaluation to identify potential HBOT risks and record the physician's clinical decision before a treatment prescription is considered.",
  },
  {
    order: 2,
    formType: "informed_consent",
    formCode: "HYOX-PEMA-HBOT-F02",
    formTitle: "Informed Consent for Hyperbaric Oxygen Therapy",
    subtitle: "HYOX PEMA HBOT F02",
    formVersion: "1.0",
    repeatable: false,
    clinicalApprovalRequired: true,
    timingNote:
      "The authorised clinician should explain the proposed HBOT course in language the client understands, answer questions and complete all blanks before signatures are obtained.",
  },
  {
    order: 3,
    formType: "safety_undertaking",
    formCode: "HYOX-PEMA-HBOT-F03",
    formTitle: "Patient Declaration and Chamber Safety Undertaking",
    subtitle: "HYOX PEMA HBOT F03",
    formVersion: "1.0",
    repeatable: false,
    clinicalApprovalRequired: true,
    timingNote:
      "Complete before the first session. The client must also comply with the daily pre-entry check before every treatment.",
  },
  {
    order: 4,
    formType: "daily_health_declaration",
    formCode: "HYOX-PEMA-HBOT-F04",
    formTitle: "Daily Pre Session Health Declaration",
    subtitle: "HYOX PEMA HBOT F04",
    formVersion: "1.0",
    repeatable: true,
    clinicalApprovalRequired: true,
    timingNote:
      "To be completed before each session. Any positive answer must be reviewed before the client enters the chamber.",
  },
  {
    order: 5,
    formType: "session_treatment",
    formCode: "HYOX-PEMA-HBOT-F06",
    formTitle: "HBOT Session Treatment Record",
    subtitle: "HYOX PEMA HBOT F06",
    formVersion: "1.0",
    repeatable: true,
    clinicalApprovalRequired: true,
    timingNote:
      "Complete for every session. Record the prescribed profile, actual treatment delivered, monitoring and client response.",
  },
  {
    order: 6,
    formType: "course_completion",
    formCode: "HYOX-PEMA-HBOT-F08",
    formTitle: "Course Completion and Follow Up Form",
    subtitle: "HYOX PEMA HBOT F08",
    formVersion: "1.0",
    repeatable: true,
    clinicalApprovalRequired: true,
    timingNote:
      "Complete at the end of the prescribed course, or when treatment is discontinued. Records course delivery, response, follow-up needs and continuity with the wider PEMA programme.",
  },
  {
    order: 7,
    formType: "client_feedback",
    formCode: "PEMA-HYOX-FEEDBACK",
    formTitle: "Client Feedback Form",
    subtitle: "Hyperbaric Oxygen experience at PEMA",
    formVersion: "1.0",
    repeatable: true,
    optional: true,
    clinicalApprovalRequired: false,
    allowUnlinkedPatient: true,
    timingNote:
      "Optional feedback on how Hyperbaric Oxygen sessions are explained, delivered and integrated into the programme. May be completed anonymously.",
  },
];

export const FORM_TEMPLATE_MAP: Record<FormType, FormTemplateMeta> =
  FORM_TEMPLATES.reduce(
    (acc, item) => {
      acc[item.formType] = item;
      return acc;
    },
    {} as Record<FormType, FormTemplateMeta>
  );

export function isValidFormType(value: string): value is FormType {
  return value in FORM_TEMPLATE_MAP;
}
