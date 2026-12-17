import { z } from "zod";
import {
  emptySignature,
  hasSignature,
  signatureSchema,
  yesNoUnselectedSchema,
} from "./common";

export const MATERIAL_RISKS_LIST = [
  { key: "earOrSinusPressure", label: "Ear or sinus pressure, pain or barotrauma" },
  { key: "temporaryChangesInVision", label: "Temporary changes in vision" },
  {
    key: "fatigueLightHeadednessHeadacheNausea",
    label: "Fatigue, light-headedness, headache or nausea",
  },
  {
    key: "anxietyOrClaustrophobicDiscomfort",
    label: "Anxiety or claustrophobic discomfort",
  },
  {
    key: "bloodGlucoseReduction",
    label: "Blood-glucose reduction, particularly in people with diabetes",
  },
  {
    key: "lungPressureInjury",
    label: "Lung pressure injury or breathing difficulty",
  },
  {
    key: "oxygenToxicity",
    label: "Oxygen toxicity, including a rare risk of seizure",
  },
  {
    key: "temporaryWorseningOfSymptoms",
    label: "Temporary worsening of symptoms or need to stop session",
  },
  {
    key: "underlyingIllnessMedicineDevice",
    label: "Risks related to an underlying illness, medicine or implanted device",
  },
  {
    key: "otherRisksSpecificToCondition",
    label: "Other risks specific to my condition explained below",
  },
] as const;

export const CLIENT_CONSENT_ITEMS = [
  {
    key: "hadOpportunityToAskQuestions",
    label: "I had the opportunity to ask questions and received understandable answers.",
  },
  {
    key: "disclosedRelevantConditions",
    label: "I disclosed relevant health conditions, medicines, allergies and devices.",
  },
  {
    key: "understandMayWithdrawConsent",
    label:
      "I understand that I may withdraw consent but should first inform the treating team so this can be done safely.",
  },
  {
    key: "agreeToFollowInstructions",
    label: "I agree to follow clothing, prohibited-item and chamber-safety instructions.",
  },
  {
    key: "authorizePrescribedCourse",
    label:
      "I authorize the prescribed HBOT course and necessary monitoring and documentation.",
  },
] as const;

export const informedConsentDraftSchema = z.object({
  effectiveDate: z.string().trim().max(40).default(""),
  clientName: z.string().trim().max(150).default(""),
  pemaRegistrationNumber: z.string().trim().max(80).default(""),
  treatingClinician: z.string().trim().max(150).default(""),
  clinicalIndicationOrProgramObjective: z.string().trim().max(500).default(""),
  proposedPressureAndSessionDuration: z.string().trim().max(200).default(""),
  plannedNumberAndFrequencyOfSessions: z.string().trim().max(200).default(""),

  materialRisksDiscussed: z
    .object({
      earOrSinusPressure: z.boolean().default(false),
      temporaryChangesInVision: z.boolean().default(false),
      fatigueLightHeadednessHeadacheNausea: z.boolean().default(false),
      anxietyOrClaustrophobicDiscomfort: z.boolean().default(false),
      bloodGlucoseReduction: z.boolean().default(false),
      lungPressureInjury: z.boolean().default(false),
      oxygenToxicity: z.boolean().default(false),
      temporaryWorseningOfSymptoms: z.boolean().default(false),
      underlyingIllnessMedicineDevice: z.boolean().default(false),
      otherRisksSpecificToCondition: z.boolean().default(false),
    })
    .default({
      earOrSinusPressure: false,
      temporaryChangesInVision: false,
      fatigueLightHeadednessHeadacheNausea: false,
      anxietyOrClaustrophobicDiscomfort: false,
      bloodGlucoseReduction: false,
      lungPressureInjury: false,
      oxygenToxicity: false,
      temporaryWorseningOfSymptoms: false,
      underlyingIllnessMedicineDevice: false,
      otherRisksSpecificToCondition: false,
    }),

  individualRisksOrPrecautionsExplained: z.string().trim().max(1500).default(""),
  reasonableAlternativesDiscussed: z.string().trim().max(1500).default(""),

  clientAcknowledgements: z
    .object({
      hadOpportunityToAskQuestions: z.boolean().default(false),
      disclosedRelevantConditions: z.boolean().default(false),
      understandMayWithdrawConsent: z.boolean().default(false),
      agreeToFollowInstructions: z.boolean().default(false),
      authorizePrescribedCourse: z.boolean().default(false),
    })
    .default({
      hadOpportunityToAskQuestions: false,
      disclosedRelevantConditions: false,
      understandMayWithdrawConsent: false,
      agreeToFollowInstructions: false,
      authorizePrescribedCourse: false,
    }),

  clientOrRepresentativeSignature: signatureSchema.default(emptySignature),
  authorizedClinicianSignature: signatureSchema.default(emptySignature),
  witnessSignature: signatureSchema.default(emptySignature),
  dateAndTime: z.string().trim().max(80).default(""),

  interpreterUsed: yesNoUnselectedSchema,
  interpreterLanguage: z.string().trim().max(80).default(""),
  interpreterNameAndSignature: signatureSchema.default(emptySignature),
});

export type InformedConsentData = z.infer<typeof informedConsentDraftSchema>;

export const informedConsentCompleteSchema = informedConsentDraftSchema.superRefine(
  (data, ctx) => {
    if (!data.clientName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["clientName"],
        message: "Client name is required",
      });
    }
    if (!data.treatingClinician) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["treatingClinician"],
        message: "Treating clinician is required",
      });
    }
    if (!data.clinicalIndicationOrProgramObjective) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["clinicalIndicationOrProgramObjective"],
        message: "Clinical indication or program objective is required",
      });
    }
    if (!data.proposedPressureAndSessionDuration) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["proposedPressureAndSessionDuration"],
        message: "Proposed pressure and session duration is required",
      });
    }
    if (!data.plannedNumberAndFrequencyOfSessions) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["plannedNumberAndFrequencyOfSessions"],
        message: "Planned number and frequency of sessions is required",
      });
    }
    for (const item of CLIENT_CONSENT_ITEMS) {
      if (!data.clientAcknowledgements[item.key]) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["clientAcknowledgements", item.key],
          message: "All consent acknowledgements must be confirmed",
        });
      }
    }
    if (!hasSignature(data.clientOrRepresentativeSignature)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["clientOrRepresentativeSignature"],
        message: "Client or authorised representative signature is required",
      });
    }
    if (!hasSignature(data.authorizedClinicianSignature)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["authorizedClinicianSignature"],
        message: "Authorized clinician signature is required",
      });
    }
    if (!data.dateAndTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dateAndTime"],
        message: "Date and time are required",
      });
    }
    if (!data.interpreterUsed) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["interpreterUsed"],
        message: "Specify whether an interpreter was used",
      });
    }
  }
);

export function getInformedConsentDefaults(): InformedConsentData {
  return informedConsentDraftSchema.parse({});
}
