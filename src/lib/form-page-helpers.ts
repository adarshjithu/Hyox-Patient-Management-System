import { FORM_VALIDATION_MAP } from "@/validations";
import type { FormType } from "@/types";
import { toDateInputValue } from "@/lib/utils";

export function buildInitialFormData(
  formType: FormType,
  patient: {
    patientId: string;
    fullName?: string;
    externalRegistrationNumber?: string;
    dateOfBirth?: string | null;
    sex?: string;
    contactNumber?: string;
    email?: string;
    occupation?: string;
    emergencyContactNumber?: string;
  }
): Record<string, unknown> {
  const defaults = FORM_VALIDATION_MAP[formType].getDefaults(patient.patientId);

  if (formType === "initial_assessment") {
    defaults.uhidOrPatientId = patient.patientId;
    if (patient.fullName) defaults.patientName = patient.fullName;
    if (patient.externalRegistrationNumber) {
      defaults.externalRegistrationNumber = patient.externalRegistrationNumber;
    }
    if (patient.dateOfBirth) {
      defaults.dateOfBirth = toDateInputValue(patient.dateOfBirth);
    }
    if (patient.sex) defaults.sex = patient.sex;
    if (patient.contactNumber) defaults.contactNumber = patient.contactNumber;
    if (patient.email) defaults.email = patient.email;
    if (patient.occupation) defaults.occupation = patient.occupation;
    if (patient.emergencyContactNumber) {
      defaults.emergencyContactNumber = patient.emergencyContactNumber;
    }
  } else if (
    formType === "informed_consent" ||
    formType === "safety_undertaking" ||
    formType === "daily_health_declaration" ||
    formType === "session_treatment" ||
    formType === "course_completion"
  ) {
    if (patient.fullName) defaults.clientName = patient.fullName;
    if (patient.externalRegistrationNumber) {
      defaults.pemaRegistrationNumber = patient.externalRegistrationNumber;
    }
  }

  // Note: client_feedback leaves nameOptional empty unless staff/client chooses to enter it
  return defaults;
}
