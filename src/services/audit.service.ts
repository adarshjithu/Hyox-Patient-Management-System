import { AuditLog, type AuditAction } from "@/models/AuditLog";
import mongoose from "mongoose";

interface RecordAuditInput {
  action: AuditAction;
  entityType: "patient" | "formSubmission" | "course" | "user";
  entityId: string;
  patientId?: string | null;
  formType?: string | null;
  userId?: string | null;
  userEmail?: string | null;
  details?: string;
}

/**
 * Records an operational audit trail entry without ever writing
 * complete medical form payloads into logs.
 */
export async function recordAuditLog(input: RecordAuditInput): Promise<void> {
  try {
    await AuditLog.create({
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      patientId: input.patientId ?? undefined,
      formType: input.formType ?? undefined,
      userId:
        input.userId && mongoose.Types.ObjectId.isValid(input.userId)
          ? new mongoose.Types.ObjectId(input.userId)
          : null,
      userEmail: input.userEmail ?? undefined,
      details: input.details,
    });
  } catch {
    // Audit logging should not crash a primary request if secondary write fails,
    // though errors are intentionally not logged with PHI.
  }
}
