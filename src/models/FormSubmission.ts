import mongoose, { Schema, type Document, type Model } from "mongoose";
import {
  FORM_TYPES,
  LEGACY_STORED_FORM_TYPES,
  type StoredFormType,
} from "@/types";

export interface IFormSubmission extends Document {
  patientRef?: mongoose.Types.ObjectId | null;
  patientId?: string | null;
  formType: StoredFormType;
  formCode: string;
  formTitle: string;
  formVersion: string;
  courseRef?: mongoose.Types.ObjectId | null;
  sessionNumber?: number | null;
  status: "draft" | "completed";
  formData: Record<string, unknown>;
  revision: number;
  isAnonymous?: boolean;
  isEquipmentOnly?: boolean;
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  finalizedBy?: mongoose.Types.ObjectId | null;
  finalizedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const FormSubmissionSchema = new Schema<IFormSubmission>(
  {
    patientRef: {
      type: Schema.Types.ObjectId,
      ref: "Patient",
      default: null,
      index: true,
    },
    patientId: {
      type: String,
      default: null,
      index: true,
      trim: true,
    },
    formType: {
      type: String,
      enum: [...FORM_TYPES, ...LEGACY_STORED_FORM_TYPES],
      required: true,
      index: true,
    },
    formCode: {
      type: String,
      required: true,
      trim: true,
    },
    formTitle: {
      type: String,
      required: true,
      trim: true,
    },
    formVersion: {
      type: String,
      required: true,
      default: "1.0",
    },
    courseRef: {
      type: Schema.Types.ObjectId,
      ref: "Course",
      default: null,
      index: true,
    },
    sessionNumber: {
      type: Number,
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: ["draft", "completed"],
      default: "draft",
      index: true,
    },
    formData: {
      type: Schema.Types.Mixed,
      default: {},
    },
    revision: {
      type: Number,
      default: 1,
      min: 1,
    },
    isAnonymous: {
      type: Boolean,
      default: false,
    },
    isEquipmentOnly: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    finalizedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    finalizedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "formSubmissions",
  }
);

FormSubmissionSchema.index({ patientRef: 1, formType: 1, createdAt: -1 });
FormSubmissionSchema.index({ courseRef: 1, sessionNumber: 1, formType: 1 });
FormSubmissionSchema.index({ formType: 1, status: 1 });

export const FormSubmission: Model<IFormSubmission> =
  mongoose.models.FormSubmission ||
  mongoose.model<IFormSubmission>("FormSubmission", FormSubmissionSchema);
