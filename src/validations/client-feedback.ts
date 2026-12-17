import { z } from "zod";
import { yesNoUnselectedSchema } from "./common";

export const EXPERIENCE_STATEMENTS = [
  {
    key: "purposeExplainedClearly",
    statement: "The session purpose and process were explained clearly",
  },
  {
    key: "screeningGaveConfidence",
    statement: "Pre-session screening and safety instructions gave me confidence",
  },
  {
    key: "bookingConvenient",
    statement: "Booking and scheduling were convenient",
  },
  {
    key: "staffTreatedWithCare",
    statement: "Staff treated me with care, dignity and respect",
  },
  {
    key: "staffHelpedEqualisation",
    statement: "Staff helped me manage pressure changes and ear equalisation",
  },
  {
    key: "chamberCleanAndPrepared",
    statement: "The chamber and surrounding area were clean and well prepared",
  },
  {
    key: "feltComfortableDuringSession",
    statement: "I felt comfortable and supported during the session",
  },
  {
    key: "privacyRespected",
    statement: "My privacy was respected throughout the experience",
  },
  {
    key: "sessionsCoordinatedWithPema",
    statement: "The HBOT sessions felt coordinated with my wider PEMA programme",
  },
  {
    key: "overallSatisfied",
    statement: "Overall, I was satisfied with my Hyperbaric Oxygen experience",
  },
] as const;

export const FEEDBACK_CHANGES_OPTIONS = [
  { key: "energyOrVitality", label: "Energy or vitality" },
  { key: "sleepQuality", label: "Sleep quality" },
  { key: "recoveryAfterActivity", label: "Recovery after activity" },
  { key: "painOrDiscomfort", label: "Pain or discomfort" },
  { key: "mentalClarityOrFocus", label: "Mental clarity or focus" },
  { key: "staminaOrPhysicalCapacity", label: "Stamina or physical capacity" },
  { key: "calmOrStressLevels", label: "Calm or stress levels" },
  { key: "woundOrTissueRecovery", label: "Wound or tissue recovery" },
  { key: "noNoticeableChange", label: "No noticeable change" },
  { key: "other", label: "Other" },
] as const;

const ratingSchema = z.enum(["", "1", "2", "3", "4", "5", "NA"]).default("");

export const clientFeedbackDraftSchema = z.object({
  submitAnonymously: z.boolean().default(false),
  nameOptional: z.string().trim().max(150).default(""),
  dateOfFeedback: z.string().trim().max(40).default(""),
  pemaProgrammeOrPackage: z.string().trim().max(200).default(""),
  sessionsCompleted: z.string().trim().max(40).default(""),
  firstHbotSessionDate: z.string().trim().max(40).default(""),
  mostRecentHbotSessionDate: z.string().trim().max(40).default(""),

  ratings: z
    .object({
      purposeExplainedClearly: ratingSchema,
      screeningGaveConfidence: ratingSchema,
      bookingConvenient: ratingSchema,
      staffTreatedWithCare: ratingSchema,
      staffHelpedEqualisation: ratingSchema,
      chamberCleanAndPrepared: ratingSchema,
      feltComfortableDuringSession: ratingSchema,
      privacyRespected: ratingSchema,
      sessionsCoordinatedWithPema: ratingSchema,
      overallSatisfied: ratingSchema,
    })
    .default({
      purposeExplainedClearly: "",
      screeningGaveConfidence: "",
      bookingConvenient: "",
      staffTreatedWithCare: "",
      staffHelpedEqualisation: "",
      chamberCleanAndPrepared: "",
      feltComfortableDuringSession: "",
      privacyRespected: "",
      sessionsCoordinatedWithPema: "",
      overallSatisfied: "",
    }),

  changesNoticed: z
    .object({
      energyOrVitality: z.boolean().default(false),
      sleepQuality: z.boolean().default(false),
      recoveryAfterActivity: z.boolean().default(false),
      painOrDiscomfort: z.boolean().default(false),
      mentalClarityOrFocus: z.boolean().default(false),
      staminaOrPhysicalCapacity: z.boolean().default(false),
      calmOrStressLevels: z.boolean().default(false),
      woundOrTissueRecovery: z.boolean().default(false),
      noNoticeableChange: z.boolean().default(false),
      other: z.boolean().default(false),
    })
    .default({
      energyOrVitality: false,
      sleepQuality: false,
      recoveryAfterActivity: false,
      painOrDiscomfort: false,
      mentalClarityOrFocus: false,
      staminaOrPhysicalCapacity: false,
      calmOrStressLevels: false,
      woundOrTissueRecovery: false,
      noNoticeableChange: false,
      other: false,
    }),
  changesOtherText: z.string().trim().max(300).default(""),

  experiencedDiscomfort: yesNoUnselectedSchema,
  discomfortDescription: z.string().trim().max(1500).default(""),
  teamRespondedAppropriately: z
    .enum(["", "Yes", "Partly", "No", "Not applicable"])
    .default(""),
  wantTeamToContact: yesNoUnselectedSchema,
  preferredContactMethod: z.enum(["", "Phone", "WhatsApp", "Email"]).default(""),

  npsScore: z
    .enum(["", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"])
    .default(""),
  mostValuableAndImprove: z.string().trim().max(2000).default(""),
  makeEasierToContinue: z.string().trim().max(2000).default(""),

  permissionToUseComments: yesNoUnselectedSchema,

  // Section 7: For team use only
  receivedBy: z.string().trim().max(150).default(""),
  receivedDate: z.string().trim().max(40).default(""),
  followUpOwnerAndAction: z.string().trim().max(1000).default(""),
  closed: z.string().trim().max(100).default(""),
});

export type ClientFeedbackData = z.infer<typeof clientFeedbackDraftSchema>;

export const clientFeedbackCompleteSchema = clientFeedbackDraftSchema.superRefine(
  (data, ctx) => {
    const hasAnyRating = Object.values(data.ratings).some((r) => r !== "");
    if (!hasAnyRating && !data.npsScore && !data.mostValuableAndImprove) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["ratings"],
        message: "Please provide at least one rating, NPS score, or written comment",
      });
    }
  }
);

export function getClientFeedbackDefaults(): ClientFeedbackData {
  return clientFeedbackDraftSchema.parse({});
}
