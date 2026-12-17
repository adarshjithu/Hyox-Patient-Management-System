import { z } from "zod";
import {
  emptySignature,
  hasSignature,
  signatureSchema,
  yesNoUnselectedSchema,
} from "./common";

export const DAILY_HEALTH_QUESTIONS = [
  {
    key: "feverColdCoughSinus",
    question: "Fever, cold, cough, congestion, ear pain or sinus symptoms",
  },
  {
    key: "breathingChestFaintness",
    question: "Breathing difficulty, chest discomfort, faintness or unusual weakness",
  },
  {
    key: "newDiagnosisInjurySurgery",
    question: "New diagnosis, injury, surgery, hospital visit or medical consultation",
  },
  {
    key: "medicationChange",
    question: "Change in medication, dose, insulin, patch, supplement or treatment",
  },
  {
    key: "bloodGlucoseOrFood",
    question: "Low or high blood-glucose episode or reduced food intake",
  },
  {
    key: "alcoholOrRecreationalDrugs",
    question: "Alcohol or recreational drug use",
  },
  {
    key: "newDressingOrSkinProduct",
    question: "New dressing, skin product, cosmetic, hair product or topical medication",
  },
  {
    key: "possiblePregnancy",
    question: "Possible pregnancy or change in pregnancy status",
  },
  {
    key: "anxietyOrConcern",
    question: "Anxiety or concern about entering or completing today's session",
  },
  {
    key: "otherChange",
    question: "Any other change that the clinical team should know about",
  },
] as const;

export const DAILY_DECLARATION_DECISIONS = [
  "Proceed as prescribed",
  "Proceed with additional precaution",
  "Hold pending clinician review",
  "Session cancelled or rescheduled",
] as const;

const questionRowSchema = z.object({
  answer: yesNoUnselectedSchema,
  details: z.string().trim().max(1000).default(""),
});

const emptyQuestionRow = () => ({ answer: "" as const, details: "" });

export const dailyHealthDeclarationDraftSchema = z.object({
  effectiveDate: z.string().trim().max(40).default(""),
  clientName: z.string().trim().max(150).default(""),
  pemaRegistrationNumber: z.string().trim().max(80).default(""),
  sessionNumber: z.string().trim().max(30).default(""),
  dateAndScheduledTime: z.string().trim().max(80).default(""),

  questions: z
    .object({
      feverColdCoughSinus: questionRowSchema.default(emptyQuestionRow),
      breathingChestFaintness: questionRowSchema.default(emptyQuestionRow),
      newDiagnosisInjurySurgery: questionRowSchema.default(emptyQuestionRow),
      medicationChange: questionRowSchema.default(emptyQuestionRow),
      bloodGlucoseOrFood: questionRowSchema.default(emptyQuestionRow),
      alcoholOrRecreationalDrugs: questionRowSchema.default(emptyQuestionRow),
      newDressingOrSkinProduct: questionRowSchema.default(emptyQuestionRow),
      possiblePregnancy: questionRowSchema.default(emptyQuestionRow),
      anxietyOrConcern: questionRowSchema.default(emptyQuestionRow),
      otherChange: questionRowSchema.default(emptyQuestionRow),
    })
    .default({
      feverColdCoughSinus: emptyQuestionRow(),
      breathingChestFaintness: emptyQuestionRow(),
      newDiagnosisInjurySurgery: emptyQuestionRow(),
      medicationChange: emptyQuestionRow(),
      bloodGlucoseOrFood: emptyQuestionRow(),
      alcoholOrRecreationalDrugs: emptyQuestionRow(),
      newDressingOrSkinProduct: emptyQuestionRow(),
      possiblePregnancy: emptyQuestionRow(),
      anxietyOrConcern: emptyQuestionRow(),
      otherChange: emptyQuestionRow(),
    }),

  clientInitialsOrSignature: signatureSchema.default(emptySignature),
  reviewedByStaff: z.string().trim().max(150).default(""),
  escalatedToClinicianIfRequired: z.string().trim().max(150).default(""),
  time: z.string().trim().max(60).default(""),

  decision: z
    .enum([
      "",
      "Proceed as prescribed",
      "Proceed with additional precaution",
      "Hold pending clinician review",
      "Session cancelled or rescheduled",
    ])
    .default(""),
});

export type DailyHealthDeclarationData = z.infer<
  typeof dailyHealthDeclarationDraftSchema
>;

export const dailyHealthDeclarationCompleteSchema =
  dailyHealthDeclarationDraftSchema.superRefine((data, ctx) => {
    if (!data.clientName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["clientName"],
        message: "Client name is required",
      });
    }
    if (!data.sessionNumber) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sessionNumber"],
        message: "Session number is required",
      });
    }
    if (!data.dateAndScheduledTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dateAndScheduledTime"],
        message: "Date and scheduled time are required",
      });
    }
    for (const q of DAILY_HEALTH_QUESTIONS) {
      if (!data.questions[q.key].answer) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["questions", q.key, "answer"],
          message: `Select Yes or No for "${q.question}"`,
        });
      }
    }
    if (!hasSignature(data.clientInitialsOrSignature)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["clientInitialsOrSignature"],
        message: "Client initials or signature is required",
      });
    }
    if (!data.reviewedByStaff) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reviewedByStaff"],
        message: "Reviewed by staff is required",
      });
    }
    if (!data.time) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["time"],
        message: "Review time is required",
      });
    }
    if (!data.decision) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["decision"],
        message: "Decision is required",
      });
    }
  });

export function getDailyHealthDeclarationDefaults(): DailyHealthDeclarationData {
  return dailyHealthDeclarationDraftSchema.parse({});
}
