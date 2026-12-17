import mongoose from "mongoose";
import { User } from "@/models/User";

/**
 * Resolves a map of userId -> display name (or email fallback) for a list of creator ObjectIds.
 */
export async function resolveCreatorNames(
  creatorIds: Array<mongoose.Types.ObjectId | string | null | undefined>
): Promise<Map<string, string>> {
  const uniqueIds = Array.from(
    new Set(
      creatorIds
        .filter((id): id is mongoose.Types.ObjectId | string => Boolean(id))
        .map((id) => String(id))
        .filter((id) => mongoose.Types.ObjectId.isValid(id))
    )
  );

  if (uniqueIds.length === 0) {
    return new Map();
  }

  const users = await User.find({
    _id: { $in: uniqueIds.map((id) => new mongoose.Types.ObjectId(id)) },
  })
    .select("name email")
    .lean();

  return new Map(
    users.map((u) => [String(u._id), u.name?.trim() || u.email || ""])
  );
}
