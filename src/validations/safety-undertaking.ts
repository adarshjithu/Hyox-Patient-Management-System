import { z } from "zod";
import { emptySignature, hasSignature, signatureSchema } from "./common";

export const SAFETY_UNDERTAKING_ITEMS = [
  {
    key: "cottonClothing",
    label:
      "I will wear only the approved clean cotton treatment clothing provided or authorised by the team.",
  },
  {
    key: "noProhibitedObjects",
    label:
      "I will not take phones, watches, jewellery, electronic devices, batteries, lighters or other unauthorised objects into the chamber.",
  },
  {
    key: "removeCosmeticsAndOils",
    label:
      "I will remove cosmetics, hair products, oils, creams, perfumes, nail products and dressings unless specifically approved.",
  },
  {
    key: "discloseMedicinesAndDevices",
    label:
      "I will disclose medicines, patches, implanted devices, wound products, hearing aids, removable dental devices and medical equipment.",
  },
  {
    key: "reportSymptomsAndChanges",
    label:
      "I will tell the team about fever, cough, congestion, ear or sinus symptoms, pregnancy possibility, alcohol use or any health change.",
  },
  {
    key: "followEqualisationInstructions",
    label:
      "I will follow instructions for pressure equalisation and immediately report pain, anxiety, breathing difficulty, unusual sensations or discomfort.",
  },
  {
    key: "understandStaffMayStop",
    label:
      "I understand that staff may postpone, interrupt or stop a session when safety or clinical suitability requires it.",
  },
  {
    key: "notAlterControls",
    label:
      "I will not alter or touch chamber controls, oxygen connections or other equipment.",
  },
  {
    key: "confirmAccurateInfo",
    label:
      "I confirm that the information I provide will be accurate and complete to the best of my knowledge.",
  },
] as const;

export const safetyUndertakingDraftSchema = z.object({
  effectiveDate: z.string().trim().max(40).default(""),
  clientName: z.string().trim().max(150).default(""),
  pemaRegistrationNumber: z.string().trim().max(80).default(""),
  pemaProgram: z.string().trim().max(150).default(""),
  plannedFirstSessionDate: z.string().trim().max(40).default(""),

  undertakings: z
    .object({
      cottonClothing: z.boolean().default(false),
      noProhibitedObjects: z.boolean().default(false),
      removeCosmeticsAndOils: z.boolean().default(false),
      discloseMedicinesAndDevices: z.boolean().default(false),
      reportSymptomsAndChanges: z.boolean().default(false),
      followEqualisationInstructions: z.boolean().default(false),
      understandStaffMayStop: z.boolean().default(false),
      notAlterControls: z.boolean().default(false),
      confirmAccurateInfo: z.boolean().default(false),
    })
    .default({
      cottonClothing: false,
      noProhibitedObjects: false,
      removeCosmeticsAndOils: false,
      discloseMedicinesAndDevices: false,
      reportSymptomsAndChanges: false,
      followEqualisationInstructions: false,
      understandStaffMayStop: false,
      notAlterControls: false,
      confirmAccurateInfo: false,
    }),

  clientOrRepresentativeSignature: signatureSchema.default(emptySignature),
  staffMemberOrientationSignature: signatureSchema.default(emptySignature),
  dateAndTime: z.string().trim().max(80).default(""),
});

export type SafetyUndertakingData = z.infer<typeof safetyUndertakingDraftSchema>;

export const safetyUndertakingCompleteSchema = safetyUndertakingDraftSchema.superRefine(
  (data, ctx) => {
    if (!data.clientName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["clientName"],
        message: "Client name is required",
      });
    }
    if (!data.plannedFirstSessionDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["plannedFirstSessionDate"],
        message: "Planned first session date is required",
      });
    }
    for (const item of SAFETY_UNDERTAKING_ITEMS) {
      if (!data.undertakings[item.key]) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["undertakings", item.key],
          message: "All safety undertaking items must be acknowledged",
        });
      }
    }
    if (!hasSignature(data.clientOrRepresentativeSignature)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["clientOrRepresentativeSignature"],
        message: "Client or representative signature is required",
      });
    }
    if (!hasSignature(data.staffMemberOrientationSignature)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["staffMemberOrientationSignature"],
        message: "Staff member orientation signature is required",
      });
    }
    if (!data.dateAndTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dateAndTime"],
        message: "Date and time are required",
      });
    }
  }
);

export function getSafetyUndertakingDefaults(): SafetyUndertakingData {
  return safetyUndertakingDraftSchema.parse({});
}
