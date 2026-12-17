"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useFormContext } from "react-hook-form";
import { AlertTriangle, ExternalLink } from "lucide-react";
import { FormSection } from "@/components/forms/shared/FormSection";
import {
  CheckboxField,
  RadioOptionsField,
  SignatureField,
  TextField,
  TextareaField,
} from "@/components/forms/shared/FormControls";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  CLINICAL_DECISION_OPTIONS,
  HBOT_RISK_FACTORS,
  MEDICAL_CLASSIFICATION_OPTIONS,
  MEDICAL_HISTORY_SYSTEMS,
} from "@/validations/initial-assessment";
import { apiClient } from "@/lib/api-client";
import { calculateAge, calculateBmi } from "@/lib/utils";

interface DuplicateMatch {
  patientId: string;
  fullName: string;
  contactNumber: string;
  externalRegistrationNumber: string;
}

export function InitialAssessmentForm({
  disabled,
  patientId,
}: {
  disabled: boolean;
  patientId?: string | null;
}) {
  const {
    watch,
    setValue,
    formState: { errors },
  } = useFormContext();

  const dateOfBirth = watch("dateOfBirth") as string;
  const dateOfAssessment = watch("dateOfAssessment") as string;
  const height = watch("height") as string;
  const weight = watch("weight") as string;
  const sex = (watch("sex") as string) || "";
  const patientName = (watch("patientName") as string) || "";
  const contactNumber = (watch("contactNumber") as string) || "";
  const externalReg = (watch("externalRegistrationNumber") as string) || "";

  const [duplicates, setDuplicates] = useState<DuplicateMatch[]>([]);

  // Auto-calculate Age from Date of Birth and Date of Assessment
  useEffect(() => {
    if (disabled) return;
    if (!dateOfBirth) return;
    const computed = calculateAge(dateOfBirth, dateOfAssessment || undefined);
    if (computed !== null) {
      setValue("age", String(computed), { shouldDirty: false });
    }
  }, [dateOfBirth, dateOfAssessment, disabled, setValue]);

  // Auto-calculate BMI from Height (cm) and Weight (kg)
  useEffect(() => {
    if (disabled) return;
    const bmiVal = calculateBmi(height, weight);
    if (bmiVal) {
      setValue("bmi", bmiVal, { shouldDirty: false });
    } else if (!height || !weight) {
      setValue("bmi", "", { shouldDirty: false });
    }
  }, [height, weight, disabled, setValue]);

  const hasDuplicateSearchCriteria =
    patientName.trim().length >= 3 ||
    contactNumber.trim().length >= 6 ||
    externalReg.trim().length >= 2;

  // Check for existing patients to prevent duplicates before registering
  useEffect(() => {
    if (disabled || !hasDuplicateSearchCriteria) {
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const params: Record<string, string> = {};
        if (patientName.trim().length >= 3)
          params.fullName = patientName.trim();
        if (contactNumber.trim().length >= 6)
          params.contactNumber = contactNumber.trim();
        if (externalReg.trim().length >= 2)
          params.externalRegistrationNumber = externalReg.trim();
        if (patientId) params.excludePatientId = patientId;

        const { data } = await apiClient.get<{ matches?: DuplicateMatch[] }>(
          "/api/patients/check-duplicate",
          { params, signal: controller.signal }
        );
        if (!cancelled) {
          setDuplicates(data.matches || []);
        }
      } catch {
        // Non-blocking advisory check
      }
    }, 450);

    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timer);
    };
  }, [
    patientName,
    contactNumber,
    externalReg,
    patientId,
    disabled,
    hasDuplicateSearchCriteria,
  ]);

  const visibleDuplicates = hasDuplicateSearchCriteria ? duplicates : [];

  const sysErrors = (errors.relevantMedicalHistory || {}) as Record<
    string,
    { message?: string }
  >;
  const riskErrors = (errors.riskAssessment || {}) as Record<
    string,
    { message?: string }
  >;

  return (
    <div className="space-y-5">
      {/* Document metadata strip matching PDF Page 1 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-md border border-slate-200 bg-white p-3 text-xs">
        <TextField
          name="centre"
          label="CENTRE"
          disabled={disabled}
        />
        <TextField
          name="chamber"
          label="CHAMBER"
          disabled={disabled}
        />
        <div className="space-y-1">
          <Label className="text-xs font-medium text-slate-700">
            DOCUMENT TYPE
          </Label>
          <div className="h-8 flex items-center px-2.5 rounded border border-slate-200 bg-slate-50 text-xs text-slate-700">
            Initial Medical Assessment
          </div>
        </div>
        <div className="space-y-1">
          <Label className="text-xs font-medium text-slate-700">
            FORM VERSION
          </Label>
          <div className="h-8 flex items-center px-2.5 rounded border border-slate-200 bg-slate-50 text-xs text-slate-700">
            1.0
          </div>
        </div>
      </div>

      {/* Section 1: Patient Identification */}
      <FormSection number={1} title="PATIENT IDENTIFICATION">
        {visibleDuplicates.length > 0 && (
          <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="size-4 text-amber-700 shrink-0" />
              <span>Possible Existing Patient Record Detected</span>
            </div>
            <p>
              Matching patient record(s) found. Verify before saving to avoid
              creating a duplicate patient:
            </p>
            <div className="flex flex-wrap gap-2">
              {visibleDuplicates.map((d) => (
                <Link
                  key={d.patientId}
                  href={`/records/${encodeURIComponent(d.patientId)}`}
                  className="inline-flex items-center gap-1 rounded border border-amber-300 bg-white px-2 py-1 font-medium text-[#0f2942] hover:bg-amber-100"
                >
                  <span className="font-semibold">{d.patientId}</span>
                  <span>— {d.fullName || "Unnamed"}</span>
                  <ExternalLink className="size-3" />
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField
            name="patientName"
            label="PATIENT NAME"
            required
            disabled={disabled}
            placeholder="Full legal name"
          />
          <TextField
            name="uhidOrPatientId"
            label="UHID OR PATIENT ID"
            disabled={disabled}
            readOnly
            placeholder="System generated Patient ID"
          />
          <TextField
            name="dateOfBirth"
            label="DATE OF BIRTH"
            type="date"
            required
            disabled={disabled}
          />
          <TextField
            name="age"
            label="AGE"
            disabled={disabled}
            placeholder="Calculated from DOB"
            suffix="years"
          />
          <div className="space-y-1">
            <Label className="text-xs font-medium text-slate-700">
              SEX <span className="text-red-600">*</span>
            </Label>
            <Select
              value={sex}
              disabled={disabled}
              onValueChange={(val) =>
                setValue("sex", val || "", { shouldDirty: true })
              }
            >
              <SelectTrigger className="w-full h-8 text-sm bg-white disabled:bg-slate-50">
                <SelectValue placeholder="Select sex" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Male">Male</SelectItem>
                <SelectItem value="Female">Female</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
            {errors.sex && (
              <p className="text-xs text-red-600">
                {String(errors.sex.message)}
              </p>
            )}
          </div>
          <TextField
            name="contactNumber"
            label="CONTACT NUMBER"
            required
            disabled={disabled}
            placeholder="Primary phone number"
          />
          <TextField
            name="email"
            label="EMAIL"
            type="email"
            disabled={disabled}
            placeholder="email@example.com"
          />
          <TextField
            name="occupation"
            label="OCCUPATION"
            disabled={disabled}
          />
          <TextField
            name="dateOfAssessment"
            label="DATE OF ASSESSMENT"
            type="date"
            required
            disabled={disabled}
          />
          <TextField
            name="emergencyContactNumber"
            label="EMERGENCY CONTACT NUMBER"
            required
            disabled={disabled}
          />
          <TextField
            name="externalRegistrationNumber"
            label="EXISTING PEMA REGISTRATION NUMBER (Optional, distinct from system Patient ID)"
            disabled={disabled}
            placeholder="Optional external PEMA registration no."
            className="md:col-span-2"
          />
        </div>
      </FormSection>

      {/* Section 2: Reason for Requesting HBOT */}
      <FormSection number={2} title="REASON FOR REQUESTING HBOT">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <CheckboxField
            name="reasonsForRequestingHbot.generalWellness"
            label="General wellness"
            disabled={disabled}
          />
          <CheckboxField
            name="reasonsForRequestingHbot.recoveryAndFatigueManagement"
            label="Recovery and fatigue management"
            disabled={disabled}
          />
          <CheckboxField
            name="reasonsForRequestingHbot.sportsRecoveryOrPhysicalPerformance"
            label="Sports recovery or physical performance"
            disabled={disabled}
          />
          <CheckboxField
            name="reasonsForRequestingHbot.sleepRelatedConcerns"
            label="Sleep related concerns"
            disabled={disabled}
          />
          <CheckboxField
            name="reasonsForRequestingHbot.cognitiveWellness"
            label="Cognitive wellness"
            disabled={disabled}
          />
          <CheckboxField
            name="reasonsForRequestingHbot.woundHealingOrMedicalIndication"
            label="Wound healing or medical indication"
            disabled={disabled}
          />
        </div>
        <TextareaField
          name="patientPrimaryObjective"
          label="PATIENT PRIMARY OBJECTIVE"
          disabled={disabled}
          rows={2}
        />
      </FormSection>

      {/* Section 3: Previous HBOT History */}
      <FormSection number={3} title="PREVIOUS HBOT HISTORY">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <RadioOptionsField
            name="previousHbot"
            label="PREVIOUS HBOT"
            options={["Yes", "No"]}
            required
            disabled={disabled}
          />
          <TextField
            name="previousHbotIfYes"
            label="If Yes"
            disabled={disabled}
          />
          <TextField
            name="numberOfSessions"
            label="NUMBER OF SESSIONS"
            disabled={disabled}
          />
          <TextField
            name="previousChamberType"
            label="PREVIOUS CHAMBER TYPE"
            disabled={disabled}
          />
          <TextField
            name="maximumPressureExperienced"
            label="MAXIMUM PRESSURE EXPERIENCED"
            disabled={disabled}
          />
          <TextareaField
            name="anyComplications"
            label="ANY COMPLICATIONS"
            disabled={disabled}
            rows={2}
          />
          <TextareaField
            name="reasonForDiscontinuation"
            label="REASON FOR DISCONTINUATION IF APPLICABLE"
            disabled={disabled}
            rows={2}
            className="md:col-span-2"
          />
        </div>
      </FormSection>

      {/* Section 4: Relevant Medical History */}
      <FormSection number={4} title="RELEVANT MEDICAL HISTORY">
        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-sm border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-[#0e6f85] text-white text-xs uppercase tracking-wider">
                <th className="text-left px-3 py-2 font-semibold w-36">SYSTEM</th>
                <th className="text-left px-3 py-2 font-semibold">
                  RELEVANT HISTORY
                </th>
                <th className="text-center px-3 py-2 font-semibold w-40">
                  PRESENT
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {MEDICAL_HISTORY_SYSTEMS.map((row, idx) => {
                const fieldPath = `relevantMedicalHistory.${row.key}`;
                const val = (watch(fieldPath) as string) || "";
                const rowErr = sysErrors[row.key]?.message;

                return (
                  <tr
                    key={row.key}
                    className={idx % 2 === 1 ? "bg-slate-50/70" : "bg-white"}
                  >
                    <td className="px-3 py-2.5 font-semibold text-[#0f2942] align-top">
                      {row.system}
                    </td>
                    <td className="px-3 py-2.5 text-slate-700 align-top">
                      <div>{row.relevantHistory}</div>
                      {rowErr && (
                        <p className="text-xs text-red-600 mt-1">{rowErr}</p>
                      )}
                    </td>
                    <td className="px-3 py-2.5 align-top">
                      <RadioGroup
                        value={val}
                        disabled={disabled}
                        onValueChange={(next) =>
                          setValue(fieldPath, String(next ?? ""), {
                            shouldDirty: true,
                          })
                        }
                        className="flex items-center justify-center gap-4"
                      >
                        <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                          <RadioGroupItem value="Yes" disabled={disabled} />
                          <span>Yes</span>
                        </label>
                        <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                          <RadioGroupItem value="No" disabled={disabled} />
                          <span>No</span>
                        </label>
                      </RadioGroup>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <TextareaField
          name="additionalHistory"
          label="ADDITIONAL HISTORY"
          disabled={disabled}
          rows={2}
        />
      </FormSection>

      {/* Section 5: Additional Clinical History */}
      <FormSection number={5} title="ADDITIONAL CLINICAL HISTORY">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextareaField
            name="currentMedications"
            label="CURRENT MEDICATIONS"
            disabled={disabled}
            rows={2}
          />
          <TextareaField
            name="drugAllergies"
            label="DRUG ALLERGIES"
            disabled={disabled}
            rows={2}
          />
          <TextField
            name="smokingHistory"
            label="SMOKING HISTORY"
            disabled={disabled}
          />
          <TextField
            name="alcoholHistory"
            label="ALCOHOL HISTORY"
            disabled={disabled}
          />

          <div className="rounded border border-slate-200 p-3 space-y-2">
            <RadioOptionsField
              name="recentFeverOrRespiratoryInfection"
              label="RECENT FEVER OR RESPIRATORY INFECTION"
              options={["Yes", "No"]}
              disabled={disabled}
            />
            <TextField
              name="recentFeverIfYes"
              label="If yes"
              disabled={disabled}
            />
          </div>

          <div className="rounded border border-slate-200 p-3 space-y-2">
            <RadioOptionsField
              name="previousPneumothorax"
              label="PREVIOUS PNEUMOTHORAX"
              options={["Yes", "No"]}
              disabled={disabled}
            />
            <TextField
              name="previousPneumothoraxIfYes"
              label="If Yes"
              disabled={disabled}
            />
          </div>

          <div className="rounded border border-slate-200 p-3 space-y-2">
            <RadioOptionsField
              name="historyOfSeizures"
              label="HISTORY OF SEIZURES"
              options={["Yes", "No"]}
              disabled={disabled}
            />
            <TextField
              name="historyOfSeizuresIfYes"
              label="If Yes"
              disabled={disabled}
            />
          </div>

          <div className="rounded border border-slate-200 p-3 space-y-2">
            <RadioOptionsField
              name="implantedDevices"
              label="IMPLANTED DEVICES"
              options={["Yes", "No"]}
              disabled={disabled}
            />
            <TextField
              name="implantedDevicesIfYes"
              label="If Yes"
              disabled={disabled}
            />
          </div>

          <div className="rounded border border-slate-200 p-3 space-y-2">
            <RadioOptionsField
              name="pregnancyOrPossibility"
              label="PREGNANCY OR POSSIBILITY OF PREGNANCY"
              options={["Yes", "No"]}
              disabled={disabled}
            />
            <TextField
              name="pregnancyIfYes"
              label="If Yes"
              disabled={disabled}
            />
          </div>

          <TextareaField
            name="additionalClinicalRemarks"
            label="Remarks"
            disabled={disabled}
            rows={3}
          />
        </div>
      </FormSection>

      {/* Section 6: Clinical Examination */}
      <FormSection number={6} title="CLINICAL EXAMINATION">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <TextField
            name="pulse"
            label="PULSE"
            suffix="/min"
            disabled={disabled}
          />
          <TextField
            name="bloodPressure"
            label="BLOOD PRESSURE"
            suffix="mmHg"
            disabled={disabled}
          />
          <TextField
            name="respiratoryRate"
            label="RESPIRATORY RATE"
            suffix="/min"
            disabled={disabled}
          />
          <TextField
            name="temperature"
            label="TEMPERATURE"
            suffix="°C"
            disabled={disabled}
          />
          <TextField
            name="spo2OnRoomAir"
            label="SpO₂ ON ROOM AIR"
            suffix="%"
            disabled={disabled}
          />
          <TextField
            name="height"
            label="HEIGHT"
            suffix="cm"
            disabled={disabled}
          />
          <TextField
            name="weight"
            label="WEIGHT"
            suffix="kg"
            disabled={disabled}
          />
          <TextField
            name="bmi"
            label="BMI"
            suffix="kg/m²"
            readOnly
            disabled={disabled}
            placeholder="Auto-calculated"
          />
        </div>

        <div className="space-y-3 pt-2">
          <TextareaField
            name="respiratorySystemExamination"
            label="RESPIRATORY SYSTEM EXAMINATION"
            disabled={disabled}
            rows={2}
          />
          <TextareaField
            name="cardiovascularSystemExamination"
            label="CARDIOVASCULAR SYSTEM EXAMINATION"
            disabled={disabled}
            rows={2}
          />
          <TextareaField
            name="centralNervousSystemExamination"
            label="CENTRAL NERVOUS SYSTEM EXAMINATION"
            disabled={disabled}
            rows={2}
          />
          <TextareaField
            name="entAndEarExamination"
            label="ENT AND EAR EXAMINATION"
            disabled={disabled}
            rows={2}
          />
          <TextareaField
            name="otherRelevantFindings"
            label="OTHER RELEVANT FINDINGS"
            disabled={disabled}
            rows={2}
          />
        </div>
      </FormSection>

      {/* Section 7: Investigations if Clinically Indicated */}
      <FormSection number={7} title="INVESTIGATIONS IF CLINICALLY INDICATED">
        <div className="space-y-3">
          <TextField
            name="bloodGlucose"
            label="BLOOD GLUCOSE"
            disabled={disabled}
          />
          <TextField
            name="ecgOr2dEcho"
            label="ECG OR 2D ECHOCARDIOGRAM"
            disabled={disabled}
          />
          <TextField
            name="chestXRayOrPulmonary"
            label="CHEST X RAY OR PULMONARY ASSESSMENT"
            disabled={disabled}
          />
          <TextareaField
            name="otherInvestigations"
            label="OTHER INVESTIGATIONS"
            disabled={disabled}
            rows={2}
          />
          <TextareaField
            name="reportsReviewed"
            label="REPORTS REVIEWED"
            disabled={disabled}
            rows={2}
          />
        </div>
      </FormSection>

      {/* Section 8: HBOT Risk Assessment */}
      <FormSection
        number={8}
        title="HBOT RISK ASSESSMENT"
        subtitle="Mark Yes, No or Not applicable and document relevant findings below."
      >
        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-sm border-collapse min-w-[560px]">
            <thead>
              <tr className="bg-[#0e6f85] text-white text-xs uppercase tracking-wider">
                <th className="text-left px-3 py-2 font-semibold">RISK FACTOR</th>
                <th className="text-center px-3 py-2 font-semibold w-52">
                  YES / NO / N A
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {HBOT_RISK_FACTORS.map((factor, idx) => {
                const fieldPath = `riskAssessment.${factor.key}`;
                const val = (watch(fieldPath) as string) || "";
                const rowErr = riskErrors[factor.key]?.message;

                return (
                  <tr
                    key={factor.key}
                    className={idx % 2 === 1 ? "bg-slate-50/70" : "bg-white"}
                  >
                    <td className="px-3 py-2.5 text-slate-800 align-top">
                      <div>{factor.label}</div>
                      {rowErr && (
                        <p className="text-xs text-red-600 mt-1">{rowErr}</p>
                      )}
                    </td>
                    <td className="px-3 py-2.5 align-top">
                      <RadioGroup
                        value={val}
                        disabled={disabled}
                        onValueChange={(next) =>
                          setValue(fieldPath, String(next ?? ""), {
                            shouldDirty: true,
                          })
                        }
                        className="flex items-center justify-center gap-4"
                      >
                        <label className="flex items-center gap-1 text-xs cursor-pointer">
                          <RadioGroupItem value="Yes" disabled={disabled} />
                          <span>Yes</span>
                        </label>
                        <label className="flex items-center gap-1 text-xs cursor-pointer">
                          <RadioGroupItem value="No" disabled={disabled} />
                          <span>No</span>
                        </label>
                        <label className="flex items-center gap-1 text-xs cursor-pointer">
                          <RadioGroupItem value="NA" disabled={disabled} />
                          <span>N A</span>
                        </label>
                      </RadioGroup>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <TextareaField
          name="relevantFindingsAndRiskMitigation"
          label="RELEVANT FINDINGS AND RISK MITIGATION"
          disabled={disabled}
          rows={3}
        />
      </FormSection>

      {/* Section 9: Medical Assessment and Classification */}
      <FormSection number={9} title="MEDICAL ASSESSMENT AND CLASSIFICATION">
        <RadioOptionsField
          name="medicalClassification"
          options={MEDICAL_CLASSIFICATION_OPTIONS}
          layout="column"
          required
          disabled={disabled}
        />
        <TextareaField
          name="clinicalAssessmentAndReasoning"
          label="CLINICAL ASSESSMENT AND REASONING"
          disabled={disabled}
          rows={3}
        />
      </FormSection>

      {/* Section 10: Clinical Decision */}
      <FormSection number={10} title="CLINICAL DECISION">
        <RadioOptionsField
          name="clinicalDecision"
          options={CLINICAL_DECISION_OPTIONS}
          layout="column"
          required
          disabled={disabled}
        />
        <TextareaField
          name="decisionNotesAndConditions"
          label="DECISION NOTES AND CONDITIONS"
          disabled={disabled}
          rows={3}
        />
      </FormSection>

      {/* Section 11: Physician Details */}
      <FormSection number={11} title="PHYSICIAN DETAILS">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField
            name="physicianName"
            label="PHYSICIAN NAME"
            required
            disabled={disabled}
          />
          <TextField
            name="qualifications"
            label="QUALIFICATIONS"
            disabled={disabled}
          />
          <TextField
            name="medicalRegistrationNumber"
            label="MEDICAL REGISTRATION NUMBER"
            required
            disabled={disabled}
          />
          <TextField
            name="dateAndTime"
            label="DATE AND TIME"
            type="datetime-local"
            required
            disabled={disabled}
          />
        </div>

        <SignatureField
          name="physicianSignature"
          label="SIGNATURE"
          defaultRole="Evaluating Physician"
          required
          disabled={disabled}
        />

        <p className="text-xs italic text-slate-600 border-t border-slate-100 pt-2">
          This assessment records clinical suitability at the time of evaluation.
          Any HBOT prescription, pressure, duration and number of sessions must
          be documented separately by the prescribing physician.
        </p>
      </FormSection>
    </div>
  );
}
