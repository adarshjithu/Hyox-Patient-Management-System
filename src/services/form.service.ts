import mongoose from "mongoose";
import { Patient } from "@/models/Patient";
import { FormSubmission } from "@/models/FormSubmission";
import { FormRevision } from "@/models/FormRevision";
import { Course } from "@/models/Course";
import { FORM_TEMPLATE_MAP, isValidFormType } from "@/constants/forms";
import { validateFormPayload } from "@/validations";
import { recordAuditLog } from "@/services/audit.service";
import { isValidObjectIdString } from "@/lib/utils";
import { canEditOwnedEntity } from "@/lib/permissions";
import { FORM_TYPES, type FormType, type SubmissionStatus } from "@/types";
import type { AuthenticatedUser } from "@/lib/auth-guard";

export class ServiceError extends Error {
  statusCode: number;
  details?: unknown;
  constructor(message: string, statusCode = 400, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

async function syncPatientFromInitialAssessment(
  patientId: string,
  formData: Record<string, unknown>,
  user: AuthenticatedUser
) {
  const patient = await Patient.findOne({ patientId });
  if (!patient) return;

  if (!canEditOwnedEntity(user, patient.createdBy)) {
    return;
  }

  const fullName =
    typeof formData.patientName === "string" ? formData.patientName.trim() : "";
  const dob =
    typeof formData.dateOfBirth === "string" && formData.dateOfBirth.trim()
      ? new Date(formData.dateOfBirth)
      : null;
  const sex = typeof formData.sex === "string" ? formData.sex.trim() : "";
  const contactNumber =
    typeof formData.contactNumber === "string"
      ? formData.contactNumber.trim()
      : "";
  const email =
    typeof formData.email === "string" ? formData.email.trim().toLowerCase() : "";
  const occupation =
    typeof formData.occupation === "string" ? formData.occupation.trim() : "";
  const emergencyContactNumber =
    typeof formData.emergencyContactNumber === "string"
      ? formData.emergencyContactNumber.trim()
      : "";
  const externalReg =
    typeof formData.externalRegistrationNumber === "string"
      ? formData.externalRegistrationNumber.trim()
      : "";

  if (fullName) patient.fullName = fullName;
  if (dob && !Number.isNaN(dob.getTime())) patient.dateOfBirth = dob;
  if (sex) patient.sex = sex;
  if (contactNumber) patient.contactNumber = contactNumber;
  if (email) patient.email = email;
  if (occupation) patient.occupation = occupation;
  if (emergencyContactNumber) {
    patient.emergencyContactNumber = emergencyContactNumber;
  }
  if (externalReg) {
    patient.externalRegistrationNumber = externalReg;
  }

  if (fullName && patient.status === "draft") {
    patient.status = "registered";
  }

  if (mongoose.Types.ObjectId.isValid(user.id)) {
    patient.updatedBy = new mongoose.Types.ObjectId(user.id);
  }

  await patient.save();
}

async function ensureOrGetActiveCourse(
  patientRef: mongoose.Types.ObjectId,
  courseRefInput?: string | null
): Promise<mongoose.Types.ObjectId | null> {
  if (courseRefInput && isValidObjectIdString(courseRefInput)) {
    const found = await Course.findOne({
      _id: new mongoose.Types.ObjectId(courseRefInput),
      patientRef,
    }).lean();
    if (found) return found._id;
  }

  const active = await Course.findOne({ patientRef, status: "active" })
    .sort({ courseNumber: -1 })
    .lean();
  if (active) return active._id;

  const lastCourse = await Course.findOne({ patientRef })
    .sort({ courseNumber: -1 })
    .lean();
  const nextNum = lastCourse ? lastCourse.courseNumber + 1 : 1;

  const created = await Course.create({
    patientRef,
    courseNumber: nextNum,
    status: "active",
  });
  return created._id;
}

async function syncCourseFromCompletion(
  patientRef: mongoose.Types.ObjectId,
  courseRef: mongoose.Types.ObjectId | null | undefined,
  formData: Record<string, unknown>,
  isCompleted: boolean
) {
  if (!isCompleted) return;
  const targetCourseId =
    courseRef || (await ensureOrGetActiveCourse(patientRef, null));
  if (!targetCourseId) return;

  const courseStatusMap: Record<
    string,
    "active" | "completed" | "paused" | "discontinued"
  > = {
    "Completed as prescribed": "completed",
    "Completed with protocol modification": "completed",
    "Paused for clinical review": "paused",
    "Discontinued by client": "discontinued",
    "Discontinued on clinical advice": "discontinued",
    "Transferred or referred": "discontinued",
  };

  const rawStatus =
    typeof formData.courseStatus === "string" ? formData.courseStatus : "";
  const mappedStatus = courseStatusMap[rawStatus] || "completed";

  const startDateRaw =
    typeof formData.courseStartDate === "string" ? formData.courseStartDate : "";
  const endDateRaw =
    typeof formData.courseCompletionOrDiscontinuationDate === "string"
      ? formData.courseCompletionOrDiscontinuationDate
      : "";
  const prescribedRaw =
    typeof formData.prescribedSessions === "string"
      ? parseInt(formData.prescribedSessions, 10)
      : NaN;

  await Course.findByIdAndUpdate(targetCourseId, {
    status: mappedStatus,
    programmeName:
      typeof formData.pemaProgram === "string" ? formData.pemaProgram : undefined,
    indication:
      typeof formData.hbotIndicationOrObjective === "string"
        ? formData.hbotIndicationOrObjective
        : undefined,
    startDate: startDateRaw ? new Date(startDateRaw) : undefined,
    completionDate: endDateRaw ? new Date(endDateRaw) : undefined,
    prescribedSessions: Number.isFinite(prescribedRaw) ? prescribedRaw : undefined,
  });
}

export async function listFormSubmissions(filters: {
  patientId?: string;
  formType?: FormType;
  courseRef?: string;
  sessionNumber?: number;
  status?: string;
  user?: AuthenticatedUser;
}) {
  const query: Record<string, unknown> = {};

  if (filters.patientId) {
    const patient = await Patient.findOne({ patientId: filters.patientId.trim() })
      .select("_id")
      .lean();
    if (!patient) return [];
    query.patientRef = patient._id;
  }
  if (filters.formType) {
    if (!isValidFormType(filters.formType)) {
      return [];
    }
    query.formType = filters.formType;
  } else {
    query.formType = { $in: FORM_TYPES };
  }
  if (filters.courseRef && isValidObjectIdString(filters.courseRef)) {
    query.courseRef = new mongoose.Types.ObjectId(filters.courseRef);
  }
  if (
    typeof filters.sessionNumber === "number" &&
    Number.isFinite(filters.sessionNumber)
  ) {
    query.sessionNumber = filters.sessionNumber;
  }
  if (filters.status && (filters.status === "draft" || filters.status === "completed")) {
    query.status = filters.status;
  }

  const submissions = await FormSubmission.find(query)
    .sort({ sessionNumber: 1, updatedAt: -1 })
    .lean();

  return submissions.map((s) => ({
    _id: String(s._id),
    patientRef: s.patientRef ? String(s.patientRef) : null,
    patientId: s.patientId || null,
    formType: s.formType,
    formCode: s.formCode,
    formTitle: s.formTitle,
    formVersion: s.formVersion,
    courseRef: s.courseRef ? String(s.courseRef) : null,
    sessionNumber: s.sessionNumber ?? null,
    status: s.status,
    revision: s.revision,
    isAnonymous: Boolean(s.isAnonymous),
    isEquipmentOnly: Boolean(s.isEquipmentOnly),
    createdBy: s.createdBy ? String(s.createdBy) : null,
    canEdit: filters.user ? canEditOwnedEntity(filters.user, s.createdBy) : false,
    finalizedBy: s.finalizedBy ? String(s.finalizedBy) : null,
    finalizedAt: s.finalizedAt ? s.finalizedAt.toISOString() : null,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
    formData: s.formData as Record<string, unknown>,
  }));
}

export async function getFormSubmissionById(submissionId: string) {
  if (!isValidObjectIdString(submissionId)) {
    throw new ServiceError("Invalid submission identifier.", 400);
  }

  const submission = await FormSubmission.findById(submissionId).lean();
  if (!submission || !isValidFormType(submission.formType)) return null;

  const [patient, revisions] = await Promise.all([
    submission.patientRef
      ? Patient.findById(submission.patientRef)
          .select("patientId fullName externalRegistrationNumber dateOfBirth sex contactNumber status")
          .lean()
      : null,
    FormRevision.find({ submissionRef: submission._id })
      .sort({ revision: -1 })
      .lean(),
  ]);

  return {
    submission: {
      _id: String(submission._id),
      patientRef: submission.patientRef ? String(submission.patientRef) : null,
      patientId: submission.patientId || patient?.patientId || null,
      formType: submission.formType,
      formCode: submission.formCode,
      formTitle: submission.formTitle,
      formVersion: submission.formVersion,
      courseRef: submission.courseRef ? String(submission.courseRef) : null,
      sessionNumber: submission.sessionNumber ?? null,
      status: submission.status,
      revision: submission.revision,
      isAnonymous: Boolean(submission.isAnonymous),
      isEquipmentOnly: Boolean(submission.isEquipmentOnly),
      createdBy: submission.createdBy ? String(submission.createdBy) : null,
      finalizedBy: submission.finalizedBy ? String(submission.finalizedBy) : null,
      finalizedAt: submission.finalizedAt
        ? submission.finalizedAt.toISOString()
        : null,
      createdAt: submission.createdAt.toISOString(),
      updatedAt: submission.updatedAt.toISOString(),
      formData: submission.formData as Record<string, unknown>,
    },
    patient: patient
      ? {
          _id: String(patient._id),
          patientId: patient.patientId,
          fullName: patient.fullName || "",
          externalRegistrationNumber: patient.externalRegistrationNumber || "",
          status: patient.status,
        }
      : null,
    revisions: revisions.map((r) => ({
      _id: String(r._id),
      revision: r.revision,
      status: r.status,
      amendedByName: r.amendedByName || "",
      amendedAt: r.amendedAt.toISOString(),
      reasonForAmendment: r.reasonForAmendment,
      formData: r.formData as Record<string, unknown>,
    })),
  };
}

export async function createFormSubmission(input: {
  patientId?: string | null;
  formType: FormType;
  status: SubmissionStatus;
  formData: unknown;
  sessionNumber?: number | null;
  courseRef?: string | null;
  isAnonymous?: boolean;
  isEquipmentOnly?: boolean;
  user: AuthenticatedUser;
}) {
  const template = FORM_TEMPLATE_MAP[input.formType];
  if (!template) {
    throw new ServiceError("Unsupported form type.", 400);
  }

  const parsed = validateFormPayload(input.formType, input.status, input.formData);
  if (!parsed.success) {
    throw new ServiceError(
      "Form validation failed. Please review the highlighted fields.",
      400,
      parsed.error.flatten().fieldErrors
    );
  }

  const validatedData = parsed.data as Record<string, unknown>;
  const isUnlinkedAllowed =
    input.formType === "client_feedback" && Boolean(input.isAnonymous);

  let patientDoc = null;
  if (!isUnlinkedAllowed) {
    if (!input.patientId) {
      throw new ServiceError("Patient ID is required for this form.", 400);
    }
    patientDoc = await Patient.findOne({ patientId: input.patientId.trim() });
    if (!patientDoc) {
      throw new ServiceError("Patient record not found.", 404);
    }
  } else if (input.patientId && !(input.formType === "client_feedback" && input.isAnonymous)) {
    // Only link patient if NOT anonymous feedback
    patientDoc = await Patient.findOne({ patientId: input.patientId.trim() });
  }

  if (!template.repeatable && patientDoc) {
    const existing = await FormSubmission.findOne({
      patientRef: patientDoc._id,
      formType: input.formType,
    }).lean();
    if (existing) {
      throw new ServiceError(
        "A submission for this form already exists for this patient. Please edit the existing form.",
        409,
        { existingSubmissionId: String(existing._id) }
      );
    }
  }

  // Derive sessionNumber from formData if not explicitly passed
  let sessionNumber = input.sessionNumber ?? null;
  if (
    sessionNumber === null &&
    typeof validatedData.sessionNumber === "string" &&
    validatedData.sessionNumber.trim()
  ) {
    const parsedNum = parseInt(validatedData.sessionNumber.trim(), 10);
    if (Number.isFinite(parsedNum) && parsedNum > 0) {
      sessionNumber = parsedNum;
    }
  }

  let resolvedCourseRef: mongoose.Types.ObjectId | null = null;
  if (
    patientDoc &&
    ["daily_health_declaration", "session_treatment", "course_completion"].includes(
      input.formType
    )
  ) {
    resolvedCourseRef = await ensureOrGetActiveCourse(
      patientDoc._id,
      input.courseRef
    );
  }

  const userObjId = mongoose.Types.ObjectId.isValid(input.user.id)
    ? new mongoose.Types.ObjectId(input.user.id)
    : undefined;

  // Ensure anonymous feedback never leaks patient linkage
  const finalPatientRef =
    input.formType === "client_feedback" && input.isAnonymous
      ? null
      : patientDoc?._id ?? null;
  const finalPatientId =
    input.formType === "client_feedback" && input.isAnonymous
      ? null
      : patientDoc?.patientId ?? null;

  if (input.formType === "client_feedback" && input.isAnonymous) {
    validatedData.nameOptional = "";
  }

  const created = await FormSubmission.create({
    patientRef: finalPatientRef,
    patientId: finalPatientId,
    formType: input.formType,
    formCode: template.formCode,
    formTitle: template.formTitle,
    formVersion: template.formVersion,
    courseRef: resolvedCourseRef,
    sessionNumber,
    status: input.status,
    formData: validatedData,
    revision: 1,
    isAnonymous: Boolean(input.isAnonymous),
    isEquipmentOnly: Boolean(input.isEquipmentOnly),
    createdBy: userObjId,
    updatedBy: userObjId,
    finalizedBy: input.status === "completed" ? userObjId : null,
    finalizedAt: input.status === "completed" ? new Date() : null,
  });

  if (input.formType === "initial_assessment" && patientDoc) {
    await syncPatientFromInitialAssessment(
      patientDoc.patientId,
      validatedData,
      input.user
    );
  }

  if (input.formType === "course_completion" && patientDoc) {
    await syncCourseFromCompletion(
      patientDoc._id,
      resolvedCourseRef,
      validatedData,
      input.status === "completed"
    );
  }

  await recordAuditLog({
    action: input.status === "completed" ? "FORM_FINALIZED" : "FORM_CREATED",
    entityType: "formSubmission",
    entityId: String(created._id),
    patientId: finalPatientId,
    formType: input.formType,
    userId: input.user.id,
    userEmail: input.user.email,
    details: `Created ${input.formType} (${input.status})`,
  });

  return {
    _id: String(created._id),
    patientId: finalPatientId,
    formType: created.formType,
    status: created.status,
    revision: created.revision,
    createdAt: created.createdAt.toISOString(),
    updatedAt: created.updatedAt.toISOString(),
  };
}

export async function updateFormSubmission(
  submissionId: string,
  input: {
    status: SubmissionStatus;
    formData: unknown;
    expectedRevision: number;
    sessionNumber?: number | null;
    courseRef?: string | null;
    user: AuthenticatedUser;
  }
) {
  if (!isValidObjectIdString(submissionId)) {
    throw new ServiceError("Invalid submission identifier.", 400);
  }

  const existing = await FormSubmission.findById(submissionId);
  if (!existing || !isValidFormType(existing.formType)) {
    throw new ServiceError("Form submission not found.", 404);
  }

  if (!canEditOwnedEntity(input.user, existing.createdBy)) {
    throw new ServiceError("You can only edit forms that you created.", 403);
  }

  if (existing.status === "completed") {
    throw new ServiceError(
      "This finalized form cannot be overwritten directly. Submit an amendment with a reason instead.",
      409,
      { requiresAmendment: true }
    );
  }

  if (existing.revision !== input.expectedRevision) {
    throw new ServiceError(
      "Concurrent edit conflict: this form was updated by another user. Please refresh before saving.",
      409,
      { conflict: true, currentRevision: existing.revision }
    );
  }

  const parsed = validateFormPayload(existing.formType, input.status, input.formData);
  if (!parsed.success) {
    throw new ServiceError(
      "Form validation failed. Please review the highlighted fields.",
      400,
      parsed.error.flatten().fieldErrors
    );
  }

  const validatedData = parsed.data as Record<string, unknown>;

  let sessionNumber = input.sessionNumber ?? existing.sessionNumber ?? null;
  if (
    typeof validatedData.sessionNumber === "string" &&
    validatedData.sessionNumber.trim()
  ) {
    const parsedNum = parseInt(validatedData.sessionNumber.trim(), 10);
    if (Number.isFinite(parsedNum) && parsedNum > 0) {
      sessionNumber = parsedNum;
    }
  }

  const userObjId = mongoose.Types.ObjectId.isValid(input.user.id)
    ? new mongoose.Types.ObjectId(input.user.id)
    : undefined;

  const updated = await FormSubmission.findOneAndUpdate(
    {
      _id: existing._id,
      revision: input.expectedRevision,
      status: "draft",
    },
    {
      $set: {
        status: input.status,
        formData: validatedData,
        sessionNumber,
        updatedBy: userObjId,
        ...(input.status === "completed"
          ? { finalizedBy: userObjId, finalizedAt: new Date() }
          : {}),
      },
      $inc: { revision: 1 },
    },
    { new: true }
  );

  if (!updated) {
    throw new ServiceError(
      "Concurrent edit conflict: this form was modified while saving. Please reload.",
      409
    );
  }

  if (updated.formType === "initial_assessment" && updated.patientId) {
    await syncPatientFromInitialAssessment(
      updated.patientId,
      validatedData,
      input.user
    );
  }

  if (updated.formType === "course_completion" && updated.patientRef) {
    await syncCourseFromCompletion(
      updated.patientRef,
      updated.courseRef,
      validatedData,
      input.status === "completed"
    );
  }

  await recordAuditLog({
    action: input.status === "completed" ? "FORM_FINALIZED" : "FORM_UPDATED",
    entityType: "formSubmission",
    entityId: String(updated._id),
    patientId: updated.patientId,
    formType: updated.formType,
    userId: input.user.id,
    userEmail: input.user.email,
    details: `Updated ${updated.formType} to revision ${updated.revision} (${updated.status})`,
  });

  return {
    _id: String(updated._id),
    patientId: updated.patientId || null,
    formType: updated.formType,
    status: updated.status,
    revision: updated.revision,
    updatedAt: updated.updatedAt.toISOString(),
  };
}

export async function amendFormSubmission(
  submissionId: string,
  input: {
    formData: unknown;
    expectedRevision: number;
    reasonForAmendment: string;
    sessionNumber?: number | null;
    user: AuthenticatedUser;
  }
) {
  if (!isValidObjectIdString(submissionId)) {
    throw new ServiceError("Invalid submission identifier.", 400);
  }

  const existing = await FormSubmission.findById(submissionId);
  if (!existing || !isValidFormType(existing.formType)) {
    throw new ServiceError("Form submission not found.", 404);
  }

  if (!canEditOwnedEntity(input.user, existing.createdBy)) {
    throw new ServiceError("You can only amend forms that you created.", 403);
  }

  if (existing.revision !== input.expectedRevision) {
    throw new ServiceError(
      "Concurrent edit conflict: this form was amended by another user. Reload before amending.",
      409
    );
  }

  const parsed = validateFormPayload(existing.formType, "completed", input.formData);
  if (!parsed.success) {
    throw new ServiceError(
      "Amended form validation failed. Please review the highlighted fields.",
      400,
      parsed.error.flatten().fieldErrors
    );
  }

  const validatedData = parsed.data as Record<string, unknown>;
  const userObjId = mongoose.Types.ObjectId.isValid(input.user.id)
    ? new mongoose.Types.ObjectId(input.user.id)
    : undefined;

  // Preserve previous signed/finalized snapshot before updating
  await FormRevision.create({
    submissionRef: existing._id,
    patientRef: existing.patientRef ?? null,
    formType: existing.formType,
    revision: existing.revision,
    status: existing.status,
    formData: existing.formData,
    amendedBy: userObjId,
    amendedByName: input.user.name,
    amendedAt: new Date(),
    reasonForAmendment: input.reasonForAmendment,
    previousFinalizedBy: existing.finalizedBy ?? null,
    previousFinalizedAt: existing.finalizedAt ?? null,
  });

  const updated = await FormSubmission.findOneAndUpdate(
    { _id: existing._id, revision: input.expectedRevision },
    {
      $set: {
        status: "completed",
        formData: validatedData,
        sessionNumber: input.sessionNumber ?? existing.sessionNumber ?? null,
        updatedBy: userObjId,
        finalizedBy: userObjId,
        finalizedAt: new Date(),
      },
      $inc: { revision: 1 },
    },
    { new: true }
  );

  if (!updated) {
    throw new ServiceError("Concurrent edit conflict while saving amendment.", 409);
  }

  if (updated.formType === "initial_assessment" && updated.patientId) {
    await syncPatientFromInitialAssessment(
      updated.patientId,
      validatedData,
      input.user
    );
  }

  await recordAuditLog({
    action: "FORM_AMENDED",
    entityType: "formSubmission",
    entityId: String(updated._id),
    patientId: updated.patientId,
    formType: updated.formType,
    userId: input.user.id,
    userEmail: input.user.email,
    details: `Amended ${updated.formType} from rev ${existing.revision} to rev ${updated.revision}`,
  });

  return {
    _id: String(updated._id),
    patientId: updated.patientId || null,
    formType: updated.formType,
    status: updated.status,
    revision: updated.revision,
    updatedAt: updated.updatedAt.toISOString(),
  };
}
