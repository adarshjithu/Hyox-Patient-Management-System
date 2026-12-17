import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface ICourse extends Document {
  patientRef: mongoose.Types.ObjectId;
  courseNumber: number;
  programmeName?: string;
  indication?: string;
  startDate?: Date | null;
  completionDate?: Date | null;
  prescribedSessions?: number | null;
  status: "active" | "completed" | "paused" | "discontinued";
  createdAt: Date;
  updatedAt: Date;
}

const CourseSchema = new Schema<ICourse>(
  {
    patientRef: {
      type: Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
      index: true,
    },
    courseNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    programmeName: {
      type: String,
      trim: true,
    },
    indication: {
      type: String,
      trim: true,
    },
    startDate: {
      type: Date,
      default: null,
    },
    completionDate: {
      type: Date,
      default: null,
    },
    prescribedSessions: {
      type: Number,
      default: null,
    },
    status: {
      type: String,
      enum: ["active", "completed", "paused", "discontinued"],
      default: "active",
      index: true,
    },
  },
  {
    timestamps: true,
    collection: "courses",
  }
);

CourseSchema.index({ patientRef: 1, courseNumber: 1 }, { unique: true });

export const Course: Model<ICourse> =
  mongoose.models.Course || mongoose.model<ICourse>("Course", CourseSchema);
