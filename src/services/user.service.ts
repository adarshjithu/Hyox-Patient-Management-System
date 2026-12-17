import crypto from "crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { User, type IUser } from "@/models/User";
import { Patient } from "@/models/Patient";
import { FormSubmission } from "@/models/FormSubmission";
import { ServiceError } from "@/services/form.service";
import { recordAuditLog } from "@/services/audit.service";
import { escapeRegex, isValidObjectIdString } from "@/lib/utils";
import { normalizeUserRole } from "@/lib/permissions";
import type { AuthenticatedUser } from "@/lib/auth-guard";
import type { UserRole } from "@/types";

export interface AdminUserItem {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  isBlocked: boolean;
  mustResetPassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export function generateRandomPassword(length = 12): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%&*";
  const all = upper + lower + digits + symbols;

  const chars = [
    upper[crypto.randomInt(upper.length)],
    lower[crypto.randomInt(lower.length)],
    digits[crypto.randomInt(digits.length)],
    symbols[crypto.randomInt(symbols.length)],
  ];

  for (let i = chars.length; i < length; i++) {
    chars.push(all[crypto.randomInt(all.length)]);
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join("");
}

function serializeUser(
  u: Pick<
    IUser,
    | "_id"
    | "name"
    | "email"
    | "role"
    | "isActive"
    | "isBlocked"
    | "mustResetPassword"
    | "lastLoginAt"
    | "createdAt"
    | "updatedAt"
  >
): AdminUserItem {
  return {
    _id: String(u._id),
    name: u.name,
    email: u.email,
    role: normalizeUserRole(u.role),
    isActive: Boolean(u.isActive),
    isBlocked: Boolean(u.isBlocked),
    mustResetPassword: Boolean(u.mustResetPassword),
    lastLoginAt: u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : null,
    createdAt: new Date(u.createdAt).toISOString(),
    updatedAt: new Date(u.updatedAt).toISOString(),
  };
}

export async function listAdminUsers(params: {
  search?: string;
  role?: string;
  status?: string;
  excludeUserId?: string;
  page?: number;
  limit?: number;
}) {
  const requestedPage = Math.max(1, params.page ?? 1);
  const limit = Math.min(50, Math.max(1, params.limit ?? 10));

  const filter: Record<string, unknown> = {
    deletedAt: null,
  };

  if (params.excludeUserId && isValidObjectIdString(params.excludeUserId)) {
    filter._id = { $ne: new mongoose.Types.ObjectId(params.excludeUserId) };
  }

  if (params.role === "admin" || params.role === "sub_admin") {
    filter.role = params.role;
  }

  if (params.status === "active") {
    filter.isBlocked = { $ne: true };
    filter.isActive = true;
  } else if (params.status === "blocked") {
    filter.$or = [{ isBlocked: true }, { isActive: false }];
  }

  if (params.search && params.search.trim().length > 0) {
    const regex = new RegExp(escapeRegex(params.search.trim()), "i");
    const searchOr = [{ name: regex }, { email: regex }];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or as Record<string, unknown>[] }, { $or: searchOr }];
      delete filter.$or;
    } else {
      filter.$or = searchOr;
    }
  }

  const total = await User.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(requestedPage, totalPages);
  const skip = (page - 1) * limit;

  const users = await User.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  return {
    items: users.map(serializeUser),
    total,
    page,
    limit,
    totalPages,
  };
}

export async function getAdminUserById(userId: string) {
  if (!isValidObjectIdString(userId)) {
    throw new ServiceError("Invalid user identifier.", 400);
  }

  const user = await User.findOne({ _id: userId, deletedAt: null }).lean();
  if (!user) {
    return null;
  }

  const [recordsCreated, formsCreated] = await Promise.all([
    Patient.countDocuments({ createdBy: user._id }),
    FormSubmission.countDocuments({ createdBy: user._id }),
  ]);

  return {
    user: serializeUser(user),
    stats: {
      recordsCreated,
      formsCreated,
    },
  };
}

export async function createAdminUser(input: {
  name: string;
  email: string;
  role: UserRole;
  password?: string;
  actor: AuthenticatedUser;
}) {
  const email = input.email.trim().toLowerCase();
  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new ServiceError(
      existing.deletedAt
        ? "A previously deleted user already uses this email address."
        : "A user with this email already exists.",
      409
    );
  }

  const plainPassword =
    input.password && input.password.trim().length >= 10
      ? input.password.trim()
      : generateRandomPassword(12);

  const passwordHash = await bcrypt.hash(plainPassword, 12);
  const actorObjId = isValidObjectIdString(input.actor.id)
    ? new mongoose.Types.ObjectId(input.actor.id)
    : null;

  const created = await User.create({
    name: input.name.trim(),
    email,
    passwordHash,
    role: input.role,
    isActive: true,
    isBlocked: false,
    mustResetPassword: true,
    createdBy: actorObjId,
    updatedBy: actorObjId,
  });

  await recordAuditLog({
    action: "USER_CREATED",
    entityType: "user",
    entityId: String(created._id),
    userId: input.actor.id,
    userEmail: input.actor.email,
    details: `Created ${created.role} account for ${created.email}`,
  });

  return {
    user: serializeUser(created),
    generatedPassword: plainPassword,
  };
}

export async function updateAdminUser(
  userId: string,
  input: {
    name?: string;
    email?: string;
    role?: UserRole;
    isBlocked?: boolean;
    regeneratePassword?: boolean;
  },
  actor: AuthenticatedUser
) {
  if (!isValidObjectIdString(userId)) {
    throw new ServiceError("Invalid user identifier.", 400);
  }

  const user = await User.findOne({ _id: userId, deletedAt: null });
  if (!user) {
    return null;
  }

  const isSelf = String(user._id) === actor.id;
  if (isSelf && input.isBlocked === true) {
    throw new ServiceError("You cannot block your own account.", 400);
  }
  if (isSelf && input.role && input.role !== "admin") {
    throw new ServiceError("You cannot remove your own admin role.", 400);
  }

  if (input.email !== undefined) {
    const nextEmail = input.email.trim().toLowerCase();
    if (nextEmail !== user.email) {
      const duplicate = await User.findOne({
        email: nextEmail,
        _id: { $ne: user._id },
      }).lean();
      if (duplicate) {
        throw new ServiceError("Another user with this email already exists.", 409);
      }
      user.email = nextEmail;
    }
  }

  if (input.name !== undefined) {
    user.name = input.name.trim();
  }
  if (input.role !== undefined) {
    user.role = input.role;
  }

  let blockChanged: boolean | null = null;
  if (input.isBlocked !== undefined && input.isBlocked !== user.isBlocked) {
    user.isBlocked = input.isBlocked;
    user.isActive = !input.isBlocked;
    blockChanged = input.isBlocked;
  }

  let generatedPassword: string | undefined;
  if (input.regeneratePassword) {
    generatedPassword = generateRandomPassword(12);
    user.passwordHash = await bcrypt.hash(generatedPassword, 12);
    user.mustResetPassword = true;
  }

  if (isValidObjectIdString(actor.id)) {
    user.updatedBy = new mongoose.Types.ObjectId(actor.id);
  }

  await user.save();

  await recordAuditLog({
    action:
      blockChanged === true
        ? "USER_BLOCKED"
        : blockChanged === false
          ? "USER_UNBLOCKED"
          : "USER_UPDATED",
    entityType: "user",
    entityId: String(user._id),
    userId: actor.id,
    userEmail: actor.email,
    details:
      blockChanged === true
        ? `Blocked user ${user.email}`
        : blockChanged === false
          ? `Unblocked user ${user.email}`
          : `Updated user ${user.email}`,
  });

  return {
    user: serializeUser(user),
    ...(generatedPassword ? { generatedPassword } : {}),
  };
}

export async function softDeleteAdminUser(
  userId: string,
  actor: AuthenticatedUser
) {
  if (!isValidObjectIdString(userId)) {
    throw new ServiceError("Invalid user identifier.", 400);
  }

  if (userId === actor.id) {
    throw new ServiceError("You cannot delete your own account.", 400);
  }

  const user = await User.findOne({ _id: userId, deletedAt: null });
  if (!user) {
    return null;
  }

  const actorObjId = isValidObjectIdString(actor.id)
    ? new mongoose.Types.ObjectId(actor.id)
    : null;

  user.deletedAt = new Date();
  user.deletedBy = actorObjId;
  user.isActive = false;
  user.isBlocked = true;
  user.updatedBy = actorObjId;

  await user.save();

  await recordAuditLog({
    action: "USER_DELETED",
    entityType: "user",
    entityId: String(user._id),
    userId: actor.id,
    userEmail: actor.email,
    details: `Soft-deleted user ${user.email}`,
  });

  return { deleted: true, id: String(user._id) };
}

export async function changeUserPassword(input: {
  user: AuthenticatedUser;
  currentPassword: string;
  newPassword: string;
}) {
  if (!isValidObjectIdString(input.user.id)) {
    throw new ServiceError("Invalid user identifier.", 400);
  }

  const user = await User.findOne({
    _id: input.user.id,
    deletedAt: null,
  }).select("+passwordHash");

  if (!user || !user.isActive || user.isBlocked) {
    throw new ServiceError("Account is not active.", 403);
  }

  const matches = await bcrypt.compare(input.currentPassword, user.passwordHash);
  if (!matches) {
    throw new ServiceError("Current password is incorrect.", 400);
  }

  if (input.currentPassword === input.newPassword) {
    throw new ServiceError(
      "New password must be different from your current password.",
      400
    );
  }

  user.passwordHash = await bcrypt.hash(input.newPassword, 12);
  user.mustResetPassword = false;
  user.updatedBy = new mongoose.Types.ObjectId(input.user.id);
  await user.save();

  await recordAuditLog({
    action: "PASSWORD_CHANGED",
    entityType: "user",
    entityId: String(user._id),
    userId: String(user._id),
    userEmail: user.email,
    details: "User updated account password",
  });

  return { success: true };
}
