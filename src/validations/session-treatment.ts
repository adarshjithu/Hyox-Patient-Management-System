import { z } from "zod";
import { emptySignature, hasSignature, signatureSchema } from "./common";

export const MONITORING_PARAMETERS = [
  { key: "bloodPressureAndPulse", label: "Blood pressure and pulse" },
  { key: "spo2AndRespiratoryStatus", label: "SpO2 and respiratory status" },
  { key: "bloodGlucoseIfApplicable", label: "Blood glucose if applicable" },
] as const;

export const SESSION_RESPONSE_OPTIONS = [
  { key: "completedAsPrescribed", label: "Completed as prescribed" },
  { key: "earOrSinusDifficulty", label: "Ear or sinus difficulty" },
  {
    key: "anxietyOrClaustrophobicDiscomfort",
    label: "Anxiety or claustrophobic discomfort",
  },
  { key: "bloodGlucoseConcern", label: "Blood-glucose concern" },
  { key: "otherSymptomOrComplication", label: "Other symptom or complication" },
  {
    key: "sessionPausedOrTerminatedEarly",
    label: "Session paused or terminated early",
  },
] as const;

const monitoringRowSchema = z.object({
  beforeSession: z.string().trim().max(120).default(""),
  afterSession: z.string().trim().max(120).default(""),
  comment: z.string().trim().max(500).default(""),
});

const emptyMonitoringRow = () => ({
  beforeSession: "",
  afterSession: "",
  comment: "",
});

export const sessionTreatmentDraftSchema = z.object({
  effectiveDate: z.string().trim().max(40).default(""),
  clientName: z.string().trim().max(150).default(""),
  pemaRegistrationNumber: z.string().trim().max(80).default(""),
  sessionNumber: z.string().trim().max(30).default(""),
  dateAndSessionNumber: z.string().trim().max(80).default(""),
  chamberIdentification: z.string().trim().max(120).default(""),
  clinicalIndicationOrProgramObjective: z.string().trim().max(400).default(""),
  supervisingClinician: z.string().trim().max(150).default(""),

  // Prescription and delivered treatment
  prescribedPressureAta: z.string().trim().max(80).default(""),
  deliveredPressureAta: z.string().trim().max(80).default(""),
  prescribedOxygenTime: z.string().trim().max(80).default(""),
  deliveredOxygenTime: z.string().trim().max(80).default(""),
  compressionStartAndTargetTime: z.string().trim().max(120).default(""),
  decompressionStartAndCompletionTime: z.string().trim().max(120).default(""),
  airBreaksIfPrescribed: z.string().trim().max(200).default(""),
  reasonForAnyVariance: z.string().trim().max(1000).default(""),

  // Monitoring table
  monitoring: z
    .object({
      bloodPressureAndPulse: monitoringRowSchema.default(emptyMonitoringRow),
      spo2AndRespiratoryStatus: monitoringRowSchema.default(emptyMonitoringRow),
      bloodGlucoseIfApplicable: monitoringRowSchema.default(emptyMonitoringRow),
    })
    .default({
      bloodPressureAndPulse: emptyMonitoringRow(),
      spo2AndRespiratoryStatus: emptyMonitoringRow(),
      bloodGlucoseIfApplicable: emptyMonitoringRow(),
    }),

  // Session response
  sessionResponse: z
    .object({
      completedAsPrescribed: z.boolean().default(false),
      earOrSinusDifficulty: z.boolean().default(false),
      anxietyOrClaustrophobicDiscomfort: z.boolean().default(false),
      bloodGlucoseConcern: z.boolean().default(false),
      otherSymptomOrComplication: z.boolean().default(false),
      sessionPausedOrTerminatedEarly: z.boolean().default(false),
    })
    .default({
      completedAsPrescribed: false,
      earOrSinusDifficulty: false,
      anxietyOrClaustrophobicDiscomfort: false,
      bloodGlucoseConcern: false,
      otherSymptomOrComplication: false,
      sessionPausedOrTerminatedEarly: false,
    }),

  clientToleranceAndObservations: z.string().trim().max(1500).default(""),
  interventionOrEscalation: z.string().trim().max(1500).default(""),
  postSessionInstructions: z.string().trim().max(1500).default(""),
  followUpRequiredBeforeNextSession: z.string().trim().max(1500).default(""),

  hbotTechnicianSignature: signatureSchema.default(emptySignature),
  supervisingClinicianOrReviewerSignature: signatureSchema.default(emptySignature),
  completionTime: z.string().trim().max(80).default(""),
});

export type SessionTreatmentData = z.infer<typeof sessionTreatmentDraftSchema>;

export const sessionTreatmentCompleteSchema = sessionTreatmentDraftSchema.superRefine(
  (data, ctx) => {
    if (!data.clientName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["clientName"],
        message: "Client name is required",
      });
    }
    if (!data.sessionNumber && !data.dateAndSessionNumber) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sessionNumber"],
        message: "Session number is required",
      });
    }
    if (!data.chamberIdentification) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["chamberIdentification"],
        message: "Chamber identification is required",
      });
    }
    if (!data.prescribedPressureAta) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["prescribedPressureAta"],
        message: "Prescribed pressure ATA is required",
      });
    }
    if (!data.deliveredPressureAta) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["deliveredPressureAta"],
        message: "Delivered pressure ATA is required",
      });
    }
    if (!hasSignature(data.hbotTechnicianSignature)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["hbotTechnicianSignature"],
        message: "HBOT technician signature is required",
      });
    }
    if (!data.completionTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["completionTime"],
        message: "Completion time is required",
      });
    }
  }
);

export function getSessionTreatmentDefaults(): SessionTreatmentData {
  return sessionTreatmentDraftSchema.parse({});
}
