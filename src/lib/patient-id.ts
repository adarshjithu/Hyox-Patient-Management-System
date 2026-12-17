import { Counter } from "@/models/Counter";

/**
 * Generates a server-side sequential Patient ID in the format Hyox-Pema-C01
 * using an atomic MongoDB counter document ("hyox-pema-patient").
 * Allocated IDs are never reused even if a subsequent step fails.
 */
export async function generateNextPatientId(): Promise<string> {
  const counterKey = "hyox-pema-patient";

  const updated = await Counter.findOneAndUpdate(
    { _id: counterKey },
    { $inc: { sequence: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  ).lean();

  if (!updated) {
    throw new Error("Failed to increment patient ID counter.");
  }

  const padded = String(updated.sequence).padStart(2, "0");
  return `Hyox-Pema-C${padded}`;
}
