import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IPatient extends Document {
  patientId: string;
  externalRegistrationNumber?: string;
  fullName?: string;
  dateOfBirth?: Date | null;
  sex?: string;
  contactNumber?: string;
  email?: string;
  occupation?: string;
  emergencyContactNumber?: string;
  status: "draft" | "registered" | "archived";
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PatientSchema = new Schema<IPatient>(
  {
    patientId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    externalRegistrationNumber: {
      type: String,
      trim: true,
      index: true,
      sparse: true,
    },
    fullName: {
      type: String,
      trim: true,
      index: true,
    },
    dateOfBirth: {
      type: Date,
      default: null,
    },
    sex: {
      type: String,
      trim: true,
    },
    contactNumber: {
      type: String,
      trim: true,
      index: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      index: true,
    },
    occupation: {
      type: String,
      trim: true,
    },
    emergencyContactNumber: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ["draft", "registered", "archived"],
      default: "draft",
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
    collection: "patients",
  }
);

PatientSchema.index({ fullName: "text", contactNumber: "text", email: "text", patientId: "text" });

export const Patient: Model<IPatient> =
  mongoose.models.Patient || mongoose.model<IPatient>("Patient", PatientSchema);
