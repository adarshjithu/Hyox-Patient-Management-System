import { z } from "zod";
import type { FormType } from "@/types";
import {
  initialAssessmentCompleteSchema,
  initialAssessmentDraftSchema,
  getInitialAssessmentDefaults,
} from "./initial-assessment";
import {
  informedConsentCompleteSchema,
  informedConsentDraftSchema,
  getInformedConsentDefaults,
} from "./informed-consent";
import {
  safetyUndertakingCompleteSchema,
  safetyUndertakingDraftSchema,
  getSafetyUndertakingDefaults,
} from "./safety-undertaking";
import {
  dailyHealthDeclarationCompleteSchema,
  dailyHealthDeclarationDraftSchema,
  getDailyHealthDeclarationDefaults,
} from "./daily-health-declaration";
import {
  sessionTreatmentCompleteSchema,
  sessionTreatmentDraftSchema,
  getSessionTreatmentDefaults,
} from "./session-treatment";
import {
  courseCompletionCompleteSchema,
  courseCompletionDraftSchema,
  getCourseCompletionDefaults,
} from "./course-completion";
import {
  clientFeedbackCompleteSchema,
  clientFeedbackDraftSchema,
  getClientFeedbackDefaults,
} from "./client-feedback";

export const FORM_VALIDATION_MAP: Record<
  FormType,
  {
    draftSchema: z.ZodTypeAny;
    completeSchema: z.ZodTypeAny;
    getDefaults: (patientId?: string) => Record<string, unknown>;
  }
> = {
  initial_assessment: {
    draftSchema: initialAssessmentDraftSchema,
    completeSchema: initialAssessmentCompleteSchema,
    getDefaults: (patientId) =>
      getInitialAssessmentDefaults(patientId) as unknown as Record<string, unknown>,
  },
  informed_consent: {
    draftSchema: informedConsentDraftSchema,
    completeSchema: informedConsentCompleteSchema,
    getDefaults: () =>
      getInformedConsentDefaults() as unknown as Record<string, unknown>,
  },
  safety_undertaking: {
    draftSchema: safetyUndertakingDraftSchema,
    completeSchema: safetyUndertakingCompleteSchema,
    getDefaults: () =>
      getSafetyUndertakingDefaults() as unknown as Record<string, unknown>,
  },
  daily_health_declaration: {
    draftSchema: dailyHealthDeclarationDraftSchema,
    completeSchema: dailyHealthDeclarationCompleteSchema,
    getDefaults: () =>
      getDailyHealthDeclarationDefaults() as unknown as Record<string, unknown>,
  },
  session_treatment: {
    draftSchema: sessionTreatmentDraftSchema,
    completeSchema: sessionTreatmentCompleteSchema,
    getDefaults: () =>
      getSessionTreatmentDefaults() as unknown as Record<string, unknown>,
  },
  course_completion: {
    draftSchema: courseCompletionDraftSchema,
    completeSchema: courseCompletionCompleteSchema,
    getDefaults: () =>
      getCourseCompletionDefaults() as unknown as Record<string, unknown>,
  },
  client_feedback: {
    draftSchema: clientFeedbackDraftSchema,
    completeSchema: clientFeedbackCompleteSchema,
    getDefaults: () =>
      getClientFeedbackDefaults() as unknown as Record<string, unknown>,
  },
};

export function validateFormPayload(
  formType: FormType,
  mode: "draft" | "completed",
  payload: unknown
) {
  const entry = FORM_VALIDATION_MAP[formType];
  const schema = mode === "completed" ? entry.completeSchema : entry.draftSchema;
  return schema.safeParse(payload);
}

export const patientUpdateSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required").max(150),
  externalRegistrationNumber: z.string().trim().max(80).optional().default(""),
  dateOfBirth: z.string().trim().max(30).optional().default(""),
  sex: z.enum(["", "Male", "Female", "Other"]).optional().default(""),
  contactNumber: z.string().trim().max(40).optional().default(""),
  email: z
    .string()
    .trim()
    .max(150)
    .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
      message: "Enter a valid email address",
    })
    .optional()
    .default(""),
  occupation: z.string().trim().max(120).optional().default(""),
  emergencyContactNumber: z.string().trim().max(40).optional().default(""),
  status: z.enum(["draft", "registered", "archived"]).optional(),
});

export const amendFormRequestSchema = z.object({
  reasonForAmendment: z
    .string()
    .trim()
    .min(5, "Reason for amendment must be at least 5 characters")
    .max(1000),
  expectedRevision: z.number().int().min(1),
  formData: z.record(z.string(), z.unknown()),
  sessionNumber: z.number().int().min(1).nullable().optional(),
  courseRef: z.string().nullable().optional(),
});
