import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { FormType } from "@/types";

export interface IFormRevision extends Document {
  submissionRef: mongoose.Types.ObjectId;
  patientRef?: mongoose.Types.ObjectId | null;
  formType: FormType;
  revision: number;
  status: "draft" | "completed";
  formData: Record<string, unknown>;
  amendedBy?: mongoose.Types.ObjectId;
  amendedByName?: string;
  amendedAt: Date;
  reasonForAmendment: string;
  previousFinalizedBy?: mongoose.Types.ObjectId | null;
  previousFinalizedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const FormRevisionSchema = new Schema<IFormRevision>(
  {
    submissionRef: {
      type: Schema.Types.ObjectId,
      ref: "FormSubmission",
      required: true,
      index: true,
    },
    patientRef: {
      type: Schema.Types.ObjectId,
      ref: "Patient",
      default: null,
      index: true,
    },
    formType: {
      type: String,
      required: true,
    },
    revision: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["draft", "completed"],
      required: true,
    },
    formData: {
      type: Schema.Types.Mixed,
      required: true,
    },
    amendedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    amendedByName: {
      type: String,
      trim: true,
    },
    amendedAt: {
      type: Date,
      default: Date.now,
    },
    reasonForAmendment: {
      type: String,
      required: true,
      trim: true,
    },
    previousFinalizedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    previousFinalizedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "formRevisions",
  }
);

FormRevisionSchema.index({ submissionRef: 1, revision: -1 });

export const FormRevision: Model<IFormRevision> =
  mongoose.models.FormRevision ||
  mongoose.model<IFormRevision>("FormRevision", FormRevisionSchema);
