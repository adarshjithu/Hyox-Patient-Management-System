export const FORM_TYPES = [
  "initial_assessment",
  "informed_consent",
  "safety_undertaking",
  "daily_health_declaration",
  "session_treatment",
  "course_completion",
  "client_feedback",
] as const;

export type FormType = (typeof FORM_TYPES)[number];

/**
 * Legacy form types retained solely for MongoDB document preservation
 * and excluded from active patient record workflows.
 */
export const LEGACY_STORED_FORM_TYPES = [
  "safety_timeout",
  "adverse_event",
] as const;

export type StoredFormType = FormType | (typeof LEGACY_STORED_FORM_TYPES)[number];

export type FormStatus = "not_started" | "draft" | "completed";
export type SubmissionStatus = "draft" | "completed";
export type PatientStatus = "draft" | "registered" | "archived";
export type UserRole = "admin" | "sub_admin";

export interface SignatureData {
  dataUrl: string;
  signerName: string;
  signerRole: string;
  signedAt: string;
}

export interface FormTemplateMeta {
  order: number;
  formType: FormType;
  formCode: string;
  formTitle: string;
  subtitle?: string;
  formVersion: string;
  repeatable: boolean;
  optional?: boolean;
  clinicalApprovalRequired: boolean;
  timingNote: string;
  allowUnlinkedPatient?: boolean;
}

export interface PatientSummary {
  _id: string;
  patientId: string;
  externalRegistrationNumber?: string;
  fullName?: string;
  dateOfBirth?: string | null;
  age?: number | null;
  sex?: string;
  contactNumber?: string;
  email?: string;
  occupation?: string;
  emergencyContactNumber?: string;
  status: PatientStatus;
  createdBy?: string | null;
  canEdit?: boolean;
  totalSavedForms?: number;
  completedForms?: number;
  draftForms?: number;
  createdAt: string;
  updatedAt: string;
}

export interface FormSubmissionSummary {
  _id: string;
  patientRef?: string | null;
  patientId?: string | null;
  formType: FormType;
  formCode: string;
  formTitle: string;
  formVersion: string;
  courseRef?: string | null;
  sessionNumber?: number | null;
  status: SubmissionStatus;
  revision: number;
  isAnonymous?: boolean;
  isEquipmentOnly?: boolean;
  createdBy?: string | null;
  canEdit?: boolean;
  finalizedBy?: string | null;
  finalizedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  formData?: Record<string, unknown>;
}
