import mongoose from "mongoose";
import { Patient } from "@/models/Patient";
import { FormSubmission } from "@/models/FormSubmission";
import { Course } from "@/models/Course";
import { calculateAge, escapeRegex, isValidObjectIdString } from "@/lib/utils";
import { getRecordWorkspace } from "@/services/record.service";
import { recordAuditLog } from "@/services/audit.service";
import { ServiceError } from "@/services/form.service";
import { canEditOwnedEntity } from "@/lib/permissions";
import { resolveCreatorNames } from "@/lib/creator-names";
import { FORM_TEMPLATES } from "@/constants/forms";
import { FORM_TYPES, type FormSubmissionSummary, type FormType } from "@/types";
import type { AuthenticatedUser } from "@/lib/auth-guard";

function buildPatientFilter(params: {
  search?: string;
  status?: string;
  ownership?: "all" | "mine";
  dateFrom?: string;
  dateTo?: string;
  user?: AuthenticatedUser;
}): Record<string, unknown> {
  const filter: Record<string, unknown> = {};
  if (params.status && params.status !== "all") {
    filter.status = params.status;
  } else if (!params.status) {
    filter.status = "registered";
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

  if (params.dateFrom || params.dateTo) {
    const createdAtRange: Record<string, Date> = {};
    if (params.dateFrom) {
      const from = new Date(
        params.dateFrom.includes("T")
          ? params.dateFrom
          : `${params.dateFrom}T00:00:00.000Z`
      );
      if (!Number.isNaN(from.getTime())) {
        createdAtRange.$gte = from;
      }
    }
    if (params.dateTo) {
      const to = new Date(
        params.dateTo.includes("T")
          ? params.dateTo
          : `${params.dateTo}T23:59:59.999Z`
      );
      if (!Number.isNaN(to.getTime())) {
        createdAtRange.$lte = to;
      }
    }
    if (Object.keys(createdAtRange).length > 0) {
      filter.createdAt = createdAtRange;
    }
  }

  return filter;
}

export async function listPatients(params: {
  search?: string;
  status?: string;
  ownership?: "all" | "mine";
  sortBy?: string;
  sortDir?: "asc" | "desc";
  page?: number;
  limit?: number;
  user?: AuthenticatedUser;
}) {
  const requestedPage = Math.max(1, params.page ?? 1);
  const limit = Math.min(50, Math.max(1, params.limit ?? 10));
  const filter = buildPatientFilter(params);

  const allowedSortFields = new Set([
    "patientId",
    "fullName",
    "updatedAt",
    "createdAt",
    "status",
  ]);
  const sortField =
    params.sortBy && allowedSortFields.has(params.sortBy)
      ? params.sortBy
      : "createdAt";
  const sortDirection = params.sortDir === "asc" ? 1 : -1;

  const total = await Patient.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(requestedPage, totalPages);
  const skip = (page - 1) * limit;

  const patients = await Patient.find(filter)
    .sort({ [sortField]: sortDirection, _id: sortDirection })
    .skip(skip)
    .limit(limit)
    .lean();

  const patientObjectIds = patients.map((p) => p._id);
  const [counts, creatorNames] = await Promise.all([
    patientObjectIds.length
      ? FormSubmission.aggregate<{ _id: mongoose.Types.ObjectId; total: number }>([
          {
            $match: {
              patientRef: { $in: patientObjectIds },
              formType: { $in: FORM_TYPES },
            },
          },
          { $group: { _id: "$patientRef", total: { $sum: 1 } } },
        ])
      : Promise.resolve([]),
    resolveCreatorNames(patients.map((p) => p.createdBy)),
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c.total]));

  const items = patients.map((p) => ({
    _id: String(p._id),
    patientId: p.patientId,
    externalRegistrationNumber: p.externalRegistrationNumber || "",
    fullName: p.fullName || "",
    dateOfBirth: p.dateOfBirth ? p.dateOfBirth.toISOString() : null,
    age: calculateAge(p.dateOfBirth),
    sex: p.sex || "",
    contactNumber: p.contactNumber || "",
    email: p.email || "",
    occupation: p.occupation || "",
    emergencyContactNumber: p.emergencyContactNumber || "",
    status: p.status,
    createdBy: p.createdBy ? String(p.createdBy) : null,
    createdByName: p.createdBy
      ? creatorNames.get(String(p.createdBy)) || null
      : null,
    canEdit: params.user ? canEditOwnedEntity(params.user, p.createdBy) : false,
    totalSavedForms: countMap.get(String(p._id)) ?? 0,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  }));

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getPatientDetails(
  patientId: string,
  user?: AuthenticatedUser
) {
  const workspace = await getRecordWorkspace(patientId, user);
  if (!workspace) return null;

  const courses = await Course.find({
    patientRef: new mongoose.Types.ObjectId(workspace.patient._id),
  })
    .sort({ courseNumber: -1 })
    .lean();

  return {
    ...workspace,
    courses: courses.map((c) => ({
      _id: String(c._id),
      courseNumber: c.courseNumber,
      programmeName: c.programmeName || "",
      indication: c.indication || "",
      startDate: c.startDate ? c.startDate.toISOString() : null,
      completionDate: c.completionDate ? c.completionDate.toISOString() : null,
      prescribedSessions: c.prescribedSessions ?? null,
      status: c.status,
    })),
  };
}

export async function updatePatientDetails(
  patientId: string,
  input: {
    fullName: string;
    externalRegistrationNumber?: string;
    dateOfBirth?: string;
    sex?: string;
    contactNumber?: string;
    email?: string;
    occupation?: string;
    emergencyContactNumber?: string;
    status?: "draft" | "registered" | "archived";
  },
  user: AuthenticatedUser
) {
  const patient = await Patient.findOne({ patientId: patientId.trim() });
  if (!patient) return null;

  if (!canEditOwnedEntity(user, patient.createdBy)) {
    throw new ServiceError(
      "You can only edit patient records that you created.",
      403
    );
  }

  patient.fullName = input.fullName.trim();
  patient.externalRegistrationNumber =
    input.externalRegistrationNumber?.trim() || undefined;
  patient.dateOfBirth =
    input.dateOfBirth && input.dateOfBirth.trim()
      ? new Date(input.dateOfBirth)
      : null;
  patient.sex = input.sex?.trim() || undefined;
  patient.contactNumber = input.contactNumber?.trim() || undefined;
  patient.email = input.email?.trim().toLowerCase() || undefined;
  patient.occupation = input.occupation?.trim() || undefined;
  patient.emergencyContactNumber =
    input.emergencyContactNumber?.trim() || undefined;

  if (input.status) {
    patient.status = input.status;
  } else if (patient.fullName && patient.status === "draft") {
    patient.status = "registered";
  }

  if (mongoose.Types.ObjectId.isValid(user.id)) {
    patient.updatedBy = new mongoose.Types.ObjectId(user.id);
  }

  await patient.save();

  await recordAuditLog({
    action: "PATIENT_UPDATED",
    entityType: "patient",
    entityId: String(patient._id),
    patientId: patient.patientId,
    userId: user.id,
    userEmail: user.email,
    details: `Updated patient profile for ${patient.patientId}`,
  });

  return {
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
    createdAt: patient.createdAt.toISOString(),
    updatedAt: patient.updatedAt.toISOString(),
  };
}

export interface BatchExportPatientEntry {
  patient: {
    _id: string;
    patientId: string;
    externalRegistrationNumber: string;
    fullName: string;
    dateOfBirth: string | null;
    age: number | null;
    sex: string;
    contactNumber: string;
    email: string;
    occupation: string;
    emergencyContactNumber: string;
    status: "draft" | "registered" | "archived";
    createdByName: string | null;
    createdAt: string;
    updatedAt: string;
    totalSavedForms: number;
    completedFormTypesCount: number;
  };
  formsOverview: Array<{
    order: number;
    formType: FormType;
    formCode: string;
    formTitle: string;
    statusLabel: string;
    lastUpdatedAt: string | null;
  }>;
  submissions: FormSubmissionSummary[];
}

export async function exportPatientsData(params: {
  scope: "basic" | "whole";
  search?: string;
  status?: string;
  ownership?: "all" | "mine";
  dateFrom?: string;
  dateTo?: string;
  user: AuthenticatedUser;
}): Promise<BatchExportPatientEntry[]> {
  const filter = buildPatientFilter(params);
  const patients = await Patient.find(filter)
    .sort({ createdAt: 1, _id: 1 })
    .limit(500)
    .lean();

  if (patients.length === 0) {
    return [];
  }

  const patientIds = patients.map((p) => p._id);
  const [creatorNames, rawSubmissions] = await Promise.all([
    resolveCreatorNames(patients.map((p) => p.createdBy)),
    params.scope === "whole"
      ? FormSubmission.find({
          patientRef: { $in: patientIds },
          formType: { $in: FORM_TYPES },
        })
          .sort({ sessionNumber: 1, updatedAt: -1 })
          .lean()
      : FormSubmission.find({
          patientRef: { $in: patientIds },
          formType: { $in: FORM_TYPES },
        })
          .select("patientRef formType status updatedAt")
          .sort({ updatedAt: -1 })
          .lean(),
  ]);

  const subsByPatient = new Map<string, typeof rawSubmissions>();
  for (const sub of rawSubmissions) {
    if (!sub.patientRef) continue;
    const key = String(sub.patientRef);
    const list = subsByPatient.get(key) ?? [];
    list.push(sub);
    subsByPatient.set(key, list);
  }

  return patients.map((p) => {
    const pSubs = subsByPatient.get(String(p._id)) ?? [];
    const completedTypes = new Set(
      pSubs.filter((s) => s.status === "completed").map((s) => s.formType)
    );

    const groupedByType = new Map<FormType, typeof pSubs>();
    for (const s of pSubs) {
      const ft = s.formType as FormType;
      const arr = groupedByType.get(ft) ?? [];
      arr.push(s);
      groupedByType.set(ft, arr);
    }

    const formsOverview = FORM_TEMPLATES.map((template) => {
      const list = groupedByType.get(template.formType) ?? [];
      const completedCount = list.filter((s) => s.status === "completed").length;
      const latest = list[0] ?? null;
      let statusLabel = "Not Started";
      if (list.length > 0) {
        if (template.repeatable) {
          statusLabel =
            completedCount > 0
              ? `${list.length} Submission${list.length > 1 ? "s" : ""} (${completedCount} Completed)`
              : `${list.length} Draft${list.length > 1 ? "s" : ""}`;
        } else {
          statusLabel = latest?.status === "completed" ? "Completed" : "Draft";
        }
      }
      return {
        order: template.order,
        formType: template.formType,
        formCode: template.formCode,
        formTitle: template.formTitle,
        statusLabel,
        lastUpdatedAt: latest ? latest.updatedAt.toISOString() : null,
      };
    });

    const mappedSubmissions: FormSubmissionSummary[] =
      params.scope === "whole"
        ? pSubs.map((s) => ({
            _id: String(s._id),
            patientRef: s.patientRef ? String(s.patientRef) : null,
            patientId: s.patientId || p.patientId,
            formType: s.formType as FormType,
            formCode: s.formCode,
            formTitle: s.formTitle,
            formVersion: s.formVersion,
            courseRef: s.courseRef ? String(s.courseRef) : null,
            sessionNumber: s.sessionNumber ?? null,
            status: s.status,
            revision: s.revision,
            isAnonymous: Boolean(s.isAnonymous),
            isEquipmentOnly: Boolean(s.isEquipmentOnly),
            finalizedBy: s.finalizedBy ? String(s.finalizedBy) : null,
            finalizedAt: s.finalizedAt ? s.finalizedAt.toISOString() : null,
            createdAt: s.createdAt.toISOString(),
            updatedAt: s.updatedAt.toISOString(),
            formData:
              "formData" in s
                ? (s.formData as Record<string, unknown>)
                : undefined,
          }))
        : [];

    return {
      patient: {
        _id: String(p._id),
        patientId: p.patientId,
        externalRegistrationNumber: p.externalRegistrationNumber || "",
        fullName: p.fullName || "",
        dateOfBirth: p.dateOfBirth ? p.dateOfBirth.toISOString() : null,
        age: calculateAge(p.dateOfBirth),
        sex: p.sex || "",
        contactNumber: p.contactNumber || "",
        email: p.email || "",
        occupation: p.occupation || "",
        emergencyContactNumber: p.emergencyContactNumber || "",
        status: p.status,
        createdByName: p.createdBy
          ? creatorNames.get(String(p.createdBy)) || null
          : null,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
        totalSavedForms: pSubs.length,
        completedFormTypesCount: completedTypes.size,
      },
      formsOverview,
      submissions: mappedSubmissions,
    };
  });
}
