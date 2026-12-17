import { z } from "zod";
import {
  emptySignature,
  hasSignature,
  signatureSchema,
  yesNoNaUnselectedSchema,
  yesNoUnselectedSchema,
} from "./common";

export const MEDICAL_HISTORY_SYSTEMS = [
  {
    key: "respiratory",
    system: "Respiratory",
    relevantHistory: "Asthma, COPD, pneumothorax, pulmonary surgery, air trapping",
  },
  {
    key: "cardiovascular",
    system: "Cardiovascular",
    relevantHistory: "Hypertension, ischaemic heart disease, heart failure, arrhythmia",
  },
  {
    key: "neurological",
    system: "Neurological",
    relevantHistory: "Seizures, epilepsy, stroke, head injury",
  },
  {
    key: "ent",
    system: "ENT",
    relevantHistory: "Sinusitis, ear surgery, difficulty equalising pressure",
  },
  {
    key: "ophthalmic",
    system: "Ophthalmic",
    relevantHistory: "Cataract surgery, retinal conditions, visual problems",
  },
  {
    key: "endocrine",
    system: "Endocrine",
    relevantHistory: "Diabetes, thyroid disorders",
  },
  {
    key: "renal",
    system: "Renal",
    relevantHistory: "Chronic kidney disease",
  },
  {
    key: "haematological",
    system: "Haematological",
    relevantHistory: "Anaemia, bleeding disorders",
  },
  {
    key: "psychiatric",
    system: "Psychiatric",
    relevantHistory: "Claustrophobia, anxiety, panic attacks",
  },
  {
    key: "other",
    system: "Other",
    relevantHistory: "Major surgery, implants, pregnancy possibility",
  },
] as const;

export const HBOT_RISK_FACTORS = [
  { key: "untreatedPneumothorax", label: "Untreated pneumothorax" },
  {
    key: "pulmonaryAirTrapping",
    label: "Pulmonary air trapping or significant lung disease",
  },
  {
    key: "difficultyEqualisingEarPressure",
    label: "Difficulty equalising ear pressure",
  },
  {
    key: "activeUpperRespiratoryInfection",
    label: "Active upper respiratory infection",
  },
  { key: "seizureDisorder", label: "Seizure disorder" },
  { key: "uncontrolledHypertension", label: "Uncontrolled hypertension" },
  { key: "significantCardiacDysfunction", label: "Significant cardiac dysfunction" },
  { key: "claustrophobiaOrPanicDisorder", label: "Claustrophobia or panic disorder" },
  { key: "pregnancyOrPossiblePregnancy", label: "Pregnancy or possible pregnancy" },
  { key: "relevantMedicationRelatedRisks", label: "Relevant medication related risks" },
  { key: "otherIdentifiedRisks", label: "Other identified risks" },
] as const;

export const MEDICAL_CLASSIFICATION_OPTIONS = [
  "Established medical indication for HBOT",
  "Wellness request without an established medical indication",
  "Further medical evaluation required",
  "HBOT unsuitable or contraindicated",
] as const;

export const CLINICAL_DECISION_OPTIONS = [
  "Proceed to consideration of a formal HBOT prescription",
  "Defer pending further evaluation",
  "Decline HBOT",
  "Alternative management advised",
] as const;

export const initialAssessmentDraftSchema = z.object({
  // Header metadata from PDF
  centre: z.string().trim().max(150).default("PEMA Wellness Visakhapatnam"),
  chamber: z.string().trim().max(150).default("Monoplace HBOT"),
  // Section 1: Patient Identification
  patientName: z.string().trim().max(150).default(""),
  uhidOrPatientId: z.string().trim().max(80).default(""),
  externalRegistrationNumber: z.string().trim().max(80).default(""),
  dateOfBirth: z.string().trim().max(30).default(""),
  age: z.string().trim().max(20).default(""),
  sex: z.enum(["", "Male", "Female", "Other"]).default(""),
  contactNumber: z.string().trim().max(40).default(""),
  email: z.string().trim().max(150).default(""),
  occupation: z.string().trim().max(120).default(""),
  dateOfAssessment: z.string().trim().max(30).default(""),
  emergencyContactNumber: z.string().trim().max(40).default(""),

  // Section 2: Reason for Requesting HBOT
  reasonsForRequestingHbot: z
    .object({
      generalWellness: z.boolean().default(false),
      recoveryAndFatigueManagement: z.boolean().default(false),
      sportsRecoveryOrPhysicalPerformance: z.boolean().default(false),
      sleepRelatedConcerns: z.boolean().default(false),
      cognitiveWellness: z.boolean().default(false),
      woundHealingOrMedicalIndication: z.boolean().default(false),
    })
    .default({
      generalWellness: false,
      recoveryAndFatigueManagement: false,
      sportsRecoveryOrPhysicalPerformance: false,
      sleepRelatedConcerns: false,
      cognitiveWellness: false,
      woundHealingOrMedicalIndication: false,
    }),
  patientPrimaryObjective: z.string().trim().max(1000).default(""),

  // Section 3: Previous HBOT History
  previousHbot: yesNoUnselectedSchema,
  previousHbotIfYes: z.string().trim().max(500).default(""),
  numberOfSessions: z.string().trim().max(50).default(""),
  previousChamberType: z.string().trim().max(120).default(""),
  maximumPressureExperienced: z.string().trim().max(100).default(""),
  anyComplications: z.string().trim().max(1000).default(""),
  reasonForDiscontinuation: z.string().trim().max(1000).default(""),

  // Section 4: Relevant Medical History
  relevantMedicalHistory: z
    .object({
      respiratory: yesNoUnselectedSchema,
      cardiovascular: yesNoUnselectedSchema,
      neurological: yesNoUnselectedSchema,
      ent: yesNoUnselectedSchema,
      ophthalmic: yesNoUnselectedSchema,
      endocrine: yesNoUnselectedSchema,
      renal: yesNoUnselectedSchema,
      haematological: yesNoUnselectedSchema,
      psychiatric: yesNoUnselectedSchema,
      other: yesNoUnselectedSchema,
    })
    .default({
      respiratory: "",
      cardiovascular: "",
      neurological: "",
      ent: "",
      ophthalmic: "",
      endocrine: "",
      renal: "",
      haematological: "",
      psychiatric: "",
      other: "",
    }),
  additionalHistory: z.string().trim().max(2000).default(""),

  // Section 5: Additional Clinical History
  currentMedications: z.string().trim().max(2000).default(""),
  drugAllergies: z.string().trim().max(2000).default(""),
  smokingHistory: z.string().trim().max(500).default(""),
  alcoholHistory: z.string().trim().max(500).default(""),
  recentFeverOrRespiratoryInfection: yesNoUnselectedSchema,
  recentFeverIfYes: z.string().trim().max(500).default(""),
  previousPneumothorax: yesNoUnselectedSchema,
  previousPneumothoraxIfYes: z.string().trim().max(500).default(""),
  historyOfSeizures: yesNoUnselectedSchema,
  historyOfSeizuresIfYes: z.string().trim().max(500).default(""),
  implantedDevices: yesNoUnselectedSchema,
  implantedDevicesIfYes: z.string().trim().max(500).default(""),
  pregnancyOrPossibility: yesNoUnselectedSchema,
  pregnancyIfYes: z.string().trim().max(500).default(""),
  additionalClinicalRemarks: z.string().trim().max(1500).default(""),

  // Section 6: Clinical Examination
  pulse: z.string().trim().max(30).default(""),
  bloodPressure: z.string().trim().max(40).default(""),
  respiratoryRate: z.string().trim().max(30).default(""),
  temperature: z.string().trim().max(30).default(""),
  spo2OnRoomAir: z.string().trim().max(30).default(""),
  height: z.string().trim().max(30).default(""),
  weight: z.string().trim().max(30).default(""),
  bmi: z.string().trim().max(30).default(""),
  respiratorySystemExamination: z.string().trim().max(1500).default(""),
  cardiovascularSystemExamination: z.string().trim().max(1500).default(""),
  centralNervousSystemExamination: z.string().trim().max(1500).default(""),
  entAndEarExamination: z.string().trim().max(1500).default(""),
  otherRelevantFindings: z.string().trim().max(1500).default(""),

  // Section 7: Investigations if Clinically Indicated
  bloodGlucose: z.string().trim().max(500).default(""),
  ecgOr2dEcho: z.string().trim().max(500).default(""),
  chestXRayOrPulmonary: z.string().trim().max(500).default(""),
  otherInvestigations: z.string().trim().max(1000).default(""),
  reportsReviewed: z.string().trim().max(1000).default(""),

  // Section 8: HBOT Risk Assessment
  riskAssessment: z
    .object({
      untreatedPneumothorax: yesNoNaUnselectedSchema,
      pulmonaryAirTrapping: yesNoNaUnselectedSchema,
      difficultyEqualisingEarPressure: yesNoNaUnselectedSchema,
      activeUpperRespiratoryInfection: yesNoNaUnselectedSchema,
      seizureDisorder: yesNoNaUnselectedSchema,
      uncontrolledHypertension: yesNoNaUnselectedSchema,
      significantCardiacDysfunction: yesNoNaUnselectedSchema,
      claustrophobiaOrPanicDisorder: yesNoNaUnselectedSchema,
      pregnancyOrPossiblePregnancy: yesNoNaUnselectedSchema,
      relevantMedicationRelatedRisks: yesNoNaUnselectedSchema,
      otherIdentifiedRisks: yesNoNaUnselectedSchema,
    })
    .default({
      untreatedPneumothorax: "",
      pulmonaryAirTrapping: "",
      difficultyEqualisingEarPressure: "",
      activeUpperRespiratoryInfection: "",
      seizureDisorder: "",
      uncontrolledHypertension: "",
      significantCardiacDysfunction: "",
      claustrophobiaOrPanicDisorder: "",
      pregnancyOrPossiblePregnancy: "",
      relevantMedicationRelatedRisks: "",
      otherIdentifiedRisks: "",
    }),
  relevantFindingsAndRiskMitigation: z.string().trim().max(2500).default(""),

  // Section 9: Medical Assessment and Classification
  medicalClassification: z
    .enum([
      "",
      "Established medical indication for HBOT",
      "Wellness request without an established medical indication",
      "Further medical evaluation required",
      "HBOT unsuitable or contraindicated",
    ])
    .default(""),
  clinicalAssessmentAndReasoning: z.string().trim().max(2500).default(""),

  // Section 10: Clinical Decision
  clinicalDecision: z
    .enum([
      "",
      "Proceed to consideration of a formal HBOT prescription",
      "Defer pending further evaluation",
      "Decline HBOT",
      "Alternative management advised",
    ])
    .default(""),
  decisionNotesAndConditions: z.string().trim().max(2500).default(""),

  // Section 11: Physician Details
  physicianName: z.string().trim().max(150).default(""),
  qualifications: z.string().trim().max(200).default(""),
  medicalRegistrationNumber: z.string().trim().max(100).default(""),
  physicianSignature: signatureSchema.default(emptySignature),
  dateAndTime: z.string().trim().max(80).default(""),
});

export type InitialAssessmentData = z.infer<typeof initialAssessmentDraftSchema>;

export const initialAssessmentCompleteSchema = initialAssessmentDraftSchema.superRefine(
  (data, ctx) => {
    if (!data.patientName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["patientName"],
        message: "Patient name is required",
      });
    }
    if (!data.dateOfBirth) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dateOfBirth"],
        message: "Date of birth is required",
      });
    }
    if (!data.sex) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sex"],
        message: "Sex is required",
      });
    }
    if (!data.contactNumber) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["contactNumber"],
        message: "Contact number is required",
      });
    }
    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["email"],
        message: "Enter a valid email address",
      });
    }
    if (!data.dateOfAssessment) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dateOfAssessment"],
        message: "Date of assessment is required",
      });
    }
    if (!data.emergencyContactNumber) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["emergencyContactNumber"],
        message: "Emergency contact number is required",
      });
    }
    if (!data.previousHbot) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["previousHbot"],
        message: "Select Yes or No for previous HBOT history",
      });
    }
    for (const item of MEDICAL_HISTORY_SYSTEMS) {
      if (!data.relevantMedicalHistory[item.key]) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["relevantMedicalHistory", item.key],
          message: `Select Yes or No for ${item.system}`,
        });
      }
    }
    for (const factor of HBOT_RISK_FACTORS) {
      if (!data.riskAssessment[factor.key]) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["riskAssessment", factor.key],
          message: `Select Yes, No, or N/A for ${factor.label}`,
        });
      }
    }
    if (!data.medicalClassification) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["medicalClassification"],
        message: "Medical assessment classification is required",
      });
    }
    if (!data.clinicalDecision) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["clinicalDecision"],
        message: "Clinical decision is required",
      });
    }
    if (!data.physicianName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["physicianName"],
        message: "Physician name is required",
      });
    }
    if (!data.medicalRegistrationNumber) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["medicalRegistrationNumber"],
        message: "Medical registration number is required",
      });
    }
    if (!hasSignature(data.physicianSignature)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["physicianSignature"],
        message: "Physician signature is required",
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

export function getInitialAssessmentDefaults(patientId = ""): InitialAssessmentData {
  return initialAssessmentDraftSchema.parse({
    uhidOrPatientId: patientId,
  });
}
