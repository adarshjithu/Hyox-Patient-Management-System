import mongoose from "mongoose";
import { Patient } from "@/models/Patient";
import { FormSubmission } from "@/models/FormSubmission";
import { FORM_TEMPLATES } from "@/constants/forms";
import { generateNextPatientId } from "@/lib/patient-id";
import { calculateAge, escapeRegex, isValidObjectIdString } from "@/lib/utils";
import { recordAuditLog } from "@/services/audit.service";
import { canEditOwnedEntity } from "@/lib/permissions";
import { resolveCreatorNames } from "@/lib/creator-names";
import { FORM_TYPES, type FormStatus, type FormType } from "@/types";
import type { AuthenticatedUser } from "@/lib/auth-guard";

export interface RecordListItem {
  _id: string;
  patientId: string;
  externalRegistrationNumber: string;
  fullName: string;
  status: "draft" | "registered" | "archived";
  createdBy: string | null;
  createdByName: string | null;
  canEdit: boolean;
  createdAt: string;
  updatedAt: string;
  completedFormsCount: number;
  draftFormsCount: number;
  totalSubmissionsCount: number;
}

export async function listRecords(params: {
  search?: string;
  status?: string;
  ownership?: "all" | "mine";
  sortDir?: "asc" | "desc";
  page?: number;
  limit?: number;
  user?: AuthenticatedUser;
}) {
  const requestedPage = Math.max(1, params.page ?? 1);
  const limit = Math.min(50, Math.max(1, params.limit ?? 10));

  const filter: Record<string, unknown> = {};
  if (params.status && params.status !== "all") {
    filter.status = params.status;
  }

  if (params.ownership === "mine" && params.user) {
    if (isValidObjectIdString(params.user.id)) {
      filter.createdBy = new mongoose.Types.ObjectId(params.user.id);
    } else {
      filter._id = { $in: [] };
    }
  }

  if (params.search && params.search.trim().length > 0) {
    const regex = new RegExp(escapeRegex(params.search.trim()), "i");
    filter.$or = [
      { patientId: regex },
      { fullName: regex },
      { contactNumber: regex },
      { email: regex },
      { externalRegistrationNumber: regex },
    ];
  }

  const total = await Patient.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(requestedPage, totalPages);
  const skip = (page - 1) * limit;

  const sortDirection = params.sortDir === "desc" ? -1 : 1;

  const patients = await Patient.find(filter)
    .sort({ createdAt: sortDirection, _id: sortDirection })
    .skip(skip)
    .limit(limit)
    .lean();

  const patientObjectIds = patients.map((p) => p._id);

  const [submissions, creatorNames] = await Promise.all([
    patientObjectIds.length
      ? FormSubmission.find({
          patientRef: { $in: patientObjectIds },
          formType: { $in: FORM_TYPES },
        })
          .select("patientRef formType status")
          .lean()
      : Promise.resolve([]),
    resolveCreatorNames(patients.map((p) => p.createdBy)),
  ]);

  const statsMap = new Map<
    string,
    { completedTypes: Set<string>; draftTypes: Set<string>; total: number }
  >();

  for (const sub of submissions) {
    if (!sub.patientRef) continue;
    const key = String(sub.patientRef);
    let entry = statsMap.get(key);
    if (!entry) {
      entry = { completedTypes: new Set(), draftTypes: new Set(), total: 0 };
      statsMap.set(key, entry);
    }
    entry.total += 1;
    if (sub.status === "completed") {
      entry.completedTypes.add(sub.formType);
    } else {
      entry.draftTypes.add(sub.formType);
    }
  }

  const items: RecordListItem[] = patients.map((p) => {
    const stat = statsMap.get(String(p._id));
    return {
      _id: String(p._id),
      patientId: p.patientId,
      externalRegistrationNumber: p.externalRegistrationNumber || "",
      fullName: p.fullName || "",
      status: p.status,
      createdBy: p.createdBy ? String(p.createdBy) : null,
      createdByName: p.createdBy
        ? creatorNames.get(String(p.createdBy)) || null
        : null,
      canEdit: params.user ? canEditOwnedEntity(params.user, p.createdBy) : false,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
      completedFormsCount: stat ? stat.completedTypes.size : 0,
      draftFormsCount: stat ? stat.draftTypes.size : 0,
      totalSubmissionsCount: stat ? stat.total : 0,
    };
  });

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function createNewRecord(params: {
  user: AuthenticatedUser;
  externalRegistrationNumber?: string;
}) {
  const patientId = await generateNextPatientId();

  const userObjId = mongoose.Types.ObjectId.isValid(params.user.id)
    ? new mongoose.Types.ObjectId(params.user.id)
    : undefined;

  const created = await Patient.create({
    patientId,
    externalRegistrationNumber: params.externalRegistrationNumber?.trim() || undefined,
    status: "draft",
    createdBy: userObjId,
    updatedBy: userObjId,
  });

  await recordAuditLog({
    action: "RECORD_CREATED",
    entityType: "patient",
    entityId: String(created._id),
    patientId: created.patientId,
    userId: params.user.id,
    userEmail: params.user.email,
    details: `Created new draft record ${created.patientId}`,
  });

  return {
    _id: String(created._id),
    patientId: created.patientId,
    status: created.status,
    createdAt: created.createdAt.toISOString(),
    updatedAt: created.updatedAt.toISOString(),
  };
}

export async function checkDuplicatePatients(params: {
  fullName?: string;
  contactNumber?: string;
  externalRegistrationNumber?: string;
  excludePatientId?: string;
}) {
  const orConditions: Record<string, unknown>[] = [];

  if (params.fullName && params.fullName.trim().length >= 2) {
    orConditions.push({
      fullName: new RegExp(escapeRegex(params.fullName.trim()), "i"),
    });
  }
  if (params.contactNumber && params.contactNumber.trim().length >= 4) {
    orConditions.push({
      contactNumber: new RegExp(escapeRegex(params.contactNumber.trim()), "i"),
    });
  }
  if (
    params.externalRegistrationNumber &&
    params.externalRegistrationNumber.trim().length >= 2
  ) {
    orConditions.push({
      externalRegistrationNumber: new RegExp(
        `^${escapeRegex(params.externalRegistrationNumber.trim())}$`,
        "i"
      ),
    });
  }

  if (orConditions.length === 0) {
    return [];
  }

  const query: Record<string, unknown> = { $or: orConditions };
  if (params.excludePatientId) {
    query.patientId = { $ne: params.excludePatientId };
  }

  const matches = await Patient.find(query)
    .limit(10)
    .select(
      "patientId fullName contactNumber email externalRegistrationNumber dateOfBirth status"
    )
    .lean();

  return matches.map((m) => ({
    _id: String(m._id),
    patientId: m.patientId,
    fullName: m.fullName || "",
    contactNumber: m.contactNumber || "",
    email: m.email || "",
    externalRegistrationNumber: m.externalRegistrationNumber || "",
    status: m.status,
  }));
}

export interface WorkspaceFormOverview {
  order: number;
  formType: FormType;
  formCode: string;
  formTitle: string;
  subtitle?: string;
  formVersion: string;
  repeatable: boolean;
  optional?: boolean;
  clinicalApprovalRequired: boolean;
  status: FormStatus;
  statusLabel: string;
  submissionCount: number;
  completedCount: number;
  draftCount: number;
  latestSubmissionId: string | null;
  latestSubmissionCreatedBy: string | null;
  canEditLatest: boolean;
  lastUpdatedAt: string | null;
}

export async function getRecordWorkspace(
  patientId: string,
  user?: AuthenticatedUser
) {
  const patient = await Patient.findOne({ patientId: patientId.trim() }).lean();
  if (!patient) {
    return null;
  }

  if (user) {
    await recordAuditLog({
      action: "RECORD_ACCESSED",
      entityType: "patient",
      entityId: String(patient._id),
      patientId: patient.patientId,
      userId: user.id,
      userEmail: user.email,
      details: `Accessed workspace for ${patient.patientId}`,
    });
  }

  const submissions = await FormSubmission.find({
    patientRef: patient._id,
    formType: { $in: FORM_TYPES },
  })
    .sort({ updatedAt: -1 })
    .select("_id formType status sessionNumber updatedAt createdAt revision createdBy")
    .lean();

  const grouped = new Map<FormType, typeof submissions>();
  for (const sub of submissions) {
    const formType = sub.formType as FormType;
    const list = grouped.get(formType) ?? [];
    list.push(sub);
    grouped.set(formType, list);
  }

  const forms: WorkspaceFormOverview[] = FORM_TEMPLATES.map((template) => {
    const subs = grouped.get(template.formType) ?? [];
    const completedCount = subs.filter((s) => s.status === "completed").length;
    const draftCount = subs.filter((s) => s.status === "draft").length;
    const latest = subs[0] ?? null;

    let status: FormStatus = "not_started";
    let statusLabel = "Not Started";

    if (subs.length > 0) {
      if (template.repeatable) {
        status = completedCount > 0 ? "completed" : "draft";
        statusLabel =
          completedCount > 0
            ? `${subs.length} Submission${subs.length > 1 ? "s" : ""} (${completedCount} Completed)`
            : `${subs.length} Draft${subs.length > 1 ? "s" : ""}`;
      } else {
        status = latest?.status === "completed" ? "completed" : "draft";
        statusLabel = status === "completed" ? "Completed" : "Draft";
      }
    } else if (template.formType === "client_feedback") {
      statusLabel = "Not Started (Optional)";
    }

    return {
      order: template.order,
      formType: template.formType,
      formCode: template.formCode,
      formTitle: template.formTitle,
      subtitle: template.subtitle,
      formVersion: template.formVersion,
      repeatable: template.repeatable,
      optional: template.optional,
      clinicalApprovalRequired: template.clinicalApprovalRequired,
      status,
      statusLabel,
      submissionCount: subs.length,
      completedCount,
      draftCount,
      latestSubmissionId: latest ? String(latest._id) : null,
      latestSubmissionCreatedBy: latest?.createdBy ? String(latest.createdBy) : null,
      canEditLatest: Boolean(
        latest && user && canEditOwnedEntity(user, latest.createdBy)
      ),
      lastUpdatedAt: latest ? latest.updatedAt.toISOString() : null,
    };
  });

  return {
    patient: {
      _id: String(patient._id),
      patientId: patient.patientId,
      externalRegistrationNumber: patient.externalRegistrationNumber || "",
      fullName: patient.fullName || "",
      dateOfBirth: patient.dateOfBirth ? patient.dateOfBirth.toISOString() : null,
      age: calculateAge(patient.dateOfBirth),
      sex: patient.sex || "",
      contactNumber: patient.contactNumber || "",
      email: patient.email || "",
      occupation: patient.occupation || "",
      emergencyContactNumber: patient.emergencyContactNumber || "",
      status: patient.status,
      createdBy: patient.createdBy ? String(patient.createdBy) : null,
      canEdit: Boolean(user && canEditOwnedEntity(user, patient.createdBy)),
      createdAt: patient.createdAt.toISOString(),
      updatedAt: patient.updatedAt.toISOString(),
    },
    forms,
  };
}
