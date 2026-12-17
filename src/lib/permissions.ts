import type { UserRole } from "@/types";

export function normalizeUserRole(role?: string | null): UserRole {
  return role === "admin" ? "admin" : "sub_admin";
}

export function isAdminRole(role?: string | null): boolean {
  return role === "admin";
}

export function canEditOwnedEntity(
  user: { id: string; role: UserRole },
  createdBy?: string | { toString(): string } | null
): boolean {
  if (user.role === "admin") {
    return true;
  }
  if (!createdBy) {
    return false;
  }
  return String(createdBy) === user.id;
}
