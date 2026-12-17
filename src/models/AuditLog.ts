import mongoose, { Schema, type Document, type Model } from "mongoose";

export type AuditAction =
  | "RECORD_CREATED"
  | "RECORD_ACCESSED"
  | "PATIENT_UPDATED"
  | "FORM_CREATED"
  | "FORM_UPDATED"
  | "FORM_FINALIZED"
  | "FORM_AMENDED"
  | "AUTH_LOGIN"
  | "AUTH_SETUP"
  | "AUTH_FAILED"
  | "USER_CREATED"
  | "USER_UPDATED"
  | "USER_BLOCKED"
  | "USER_UNBLOCKED"
  | "USER_DELETED"
  | "PASSWORD_CHANGED";

export interface IAuditLog extends Document {
  action: AuditAction;
  entityType: "patient" | "formSubmission" | "course" | "user";
  entityId: string;
  patientId?: string;
  formType?: string;
  userId?: mongoose.Types.ObjectId | null;
  userEmail?: string;
  details?: string;
  createdAt: Date;
}

const AuditLogSchema = new Schema<IAuditLog>(
  {
    action: {
      type: String,
      required: true,
      index: true,
    },
    entityType: {
      type: String,
      enum: ["patient", "formSubmission", "course", "user"],
      required: true,
    },
    entityId: {
      type: String,
      required: true,
      index: true,
    },
    patientId: {
      type: String,
      index: true,
    },
    formType: {
      type: String,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    userEmail: {
      type: String,
    },
    details: {
      type: String,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: "auditLogs",
  }
);

AuditLogSchema.index({ createdAt: -1 });

if (process.env.NODE_ENV !== "production" && mongoose.models.AuditLog) {
  mongoose.deleteModel("AuditLog");
}

export const AuditLog: Model<IAuditLog> =
  mongoose.models.AuditLog || mongoose.model<IAuditLog>("AuditLog", AuditLogSchema);
