import { z } from "zod";
import { emptySignature, hasSignature, signatureSchema } from "./common";

export const COURSE_STATUS_OPTIONS = [
  "Completed as prescribed",
  "Completed with protocol modification",
  "Paused for clinical review",
  "Discontinued by client",
  "Discontinued on clinical advice",
  "Transferred or referred",
] as const;

export const CLIENT_EXPERIENCE_OPTIONS = [
  { key: "improvedEnergyOrVitality", label: "Improved energy or vitality" },
  { key: "improvedSleep", label: "Improved sleep" },
  { key: "improvedRecoveryAfterActivity", label: "Improved recovery after activity" },
  { key: "reducedPainOrDiscomfort", label: "Reduced pain or discomfort" },
  { key: "improvedMentalClarityOrFocus", label: "Improved mental clarity or focus" },
  {
    key: "improvedStaminaOrPhysicalCapacity",
    label: "Improved stamina or physical capacity",
  },
  { key: "improvedCalmOrStressLevels", label: "Improved calm or stress levels" },
  { key: "woundOrTissueRecoveryNoted", label: "Wound or tissue recovery noted" },
  { key: "noNoticeableChange", label: "No noticeable change" },
  { key: "other", label: "Other" },
] as const;

export const FINAL_PLAN_OPTIONS = [
  { key: "noFurtherHbotPlanned", label: "No further HBOT currently planned" },
  {
    key: "reviewBeforeAdditionalSessions",
    label: "Review before additional sessions",
  },
  { key: "additionalPrescribedSessions", label: "Additional prescribed sessions" },
  { key: "returnToReferringClinician", label: "Return to referring clinician" },
  { key: "continueWithinPemaProgram", label: "Continue within PEMA program" },
  {
    key: "urgentOrPriorityFollowUpArranged",
    label: "Urgent or priority follow-up arranged",
  },
] as const;

export const courseCompletionDraftSchema = z.object({
  effectiveDate: z.string().trim().max(40).default(""),
  clientName: z.string().trim().max(150).default(""),
  pemaRegistrationNumber: z.string().trim().max(80).default(""),
  pemaProgram: z.string().trim().max(150).default(""),
  hbotIndicationOrObjective: z.string().trim().max(400).default(""),
  prescribedSessions: z.string().trim().max(40).default(""),
  completedSessions: z.string().trim().max(40).default(""),
  courseStartDate: z.string().trim().max(40).default(""),
  courseCompletionOrDiscontinuationDate: z.string().trim().max(40).default(""),

  courseStatus: z
    .enum([
      "",
      "Completed as prescribed",
      "Completed with protocol modification",
      "Paused for clinical review",
      "Discontinued by client",
      "Discontinued on clinical advice",
      "Transferred or referred",
    ])
    .default(""),

  clientReportedExperience: z
    .object({
      improvedEnergyOrVitality: z.boolean().default(false),
      improvedSleep: z.boolean().default(false),
      improvedRecoveryAfterActivity: z.boolean().default(false),
      reducedPainOrDiscomfort: z.boolean().default(false),
      improvedMentalClarityOrFocus: z.boolean().default(false),
      improvedStaminaOrPhysicalCapacity: z.boolean().default(false),
      improvedCalmOrStressLevels: z.boolean().default(false),
      woundOrTissueRecoveryNoted: z.boolean().default(false),
      noNoticeableChange: z.boolean().default(false),
      other: z.boolean().default(false),
    })
    .default({
      improvedEnergyOrVitality: false,
      improvedSleep: false,
      improvedRecoveryAfterActivity: false,
      reducedPainOrDiscomfort: false,
      improvedMentalClarityOrFocus: false,
      improvedStaminaOrPhysicalCapacity: false,
      improvedCalmOrStressLevels: false,
      woundOrTissueRecoveryNoted: false,
      noNoticeableChange: false,
      other: false,
    }),

  changesThatMatteredMost: z.string().trim().max(1500).default(""),
  symptomsDiscomfortOrComplications: z.string().trim().max(1500).default(""),
  clientConcernsOrUnresolvedQuestions: z.string().trim().max(1500).default(""),
  clientAbilityToContinuePemaProgram: z.string().trim().max(1500).default(""),

  objectiveFindingsOrClinicalResponse: z.string().trim().max(1500).default(""),
  protocolChangesMadeDuringCourse: z.string().trim().max(1500).default(""),
  recommendedFurtherHbotIfAny: z.string().trim().max(1000).default(""),
  requiredMedicalReviewOrReferral: z.string().trim().max(1000).default(""),
  integrationWithPemaTherapiesOrProgram: z.string().trim().max(1500).default(""),
  followUpDateAndResponsiblePerson: z.string().trim().max(500).default(""),

  finalPlan: z
    .object({
      noFurtherHbotPlanned: z.boolean().default(false),
      reviewBeforeAdditionalSessions: z.boolean().default(false),
      additionalPrescribedSessions: z.boolean().default(false),
      returnToReferringClinician: z.boolean().default(false),
      continueWithinPemaProgram: z.boolean().default(false),
      urgentOrPriorityFollowUpArranged: z.boolean().default(false),
    })
    .default({
      noFurtherHbotPlanned: false,
      reviewBeforeAdditionalSessions: false,
      additionalPrescribedSessions: false,
      returnToReferringClinician: false,
      continueWithinPemaProgram: false,
      urgentOrPriorityFollowUpArranged: false,
    }),

  clientOrRepresentativeSignature: signatureSchema.default(emptySignature),
  authorizedClinicianSignature: signatureSchema.default(emptySignature),
  pemaProgramRepresentativeSignature: signatureSchema.default(emptySignature),
  date: z.string().trim().max(40).default(""),
});

export type CourseCompletionData = z.infer<typeof courseCompletionDraftSchema>;

export const courseCompletionCompleteSchema =
  courseCompletionDraftSchema.superRefine((data, ctx) => {
    if (!data.clientName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["clientName"],
        message: "Client name is required",
      });
    }
    if (!data.courseStatus) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["courseStatus"],
        message: "Course status is required",
      });
    }
    if (!data.courseCompletionOrDiscontinuationDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["courseCompletionOrDiscontinuationDate"],
        message: "Course completion or discontinuation date is required",
      });
    }
    const anyFinalPlan = Object.values(data.finalPlan).some(Boolean);
    if (!anyFinalPlan) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["finalPlan"],
        message: "Select at least one final plan option",
      });
    }
    if (!hasSignature(data.authorizedClinicianSignature)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["authorizedClinicianSignature"],
        message: "Authorized clinician signature is required",
      });
    }
    if (!data.date) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["date"],
        message: "Completion date is required",
      });
    }
  });

export function getCourseCompletionDefaults(): CourseCompletionData {
  return courseCompletionDraftSchema.parse({});
}
