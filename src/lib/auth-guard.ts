import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectToDatabase, DatabaseConfigError, DatabaseConnectionError } from "@/lib/mongodb";
import { User } from "@/models/User";
import { normalizeUserRole } from "@/lib/permissions";
import type { UserRole } from "@/types";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  mustResetPassword?: boolean;
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }

  try {
    await connectToDatabase();
    const dbUser = await User.findById(session.user.id)
      .select("name email role isActive isBlocked deletedAt mustResetPassword")
      .lean();
    if (!dbUser || dbUser.deletedAt || !dbUser.isActive || dbUser.isBlocked) {
      return null;
    }
    return {
      id: String(dbUser._id),
      name: dbUser.name,
      email: dbUser.email,
      role: normalizeUserRole(dbUser.role),
      mustResetPassword: Boolean(dbUser.mustResetPassword),
    };
  } catch {
    return {
      id: session.user.id,
      name: session.user.name || "",
      email: session.user.email || "",
      role: normalizeUserRole((session.user as { role?: string }).role),
    };
  }
}

export async function requireApiAuth(
  allowedRoles?: UserRole[]
): Promise<
  | { ok: true; user: AuthenticatedUser }
  | { ok: false; response: NextResponse }
> {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required. Please sign in." },
        { status: 401 }
      ),
    };
  }

  try {
    await connectToDatabase();
  } catch (err) {
    if (err instanceof DatabaseConfigError || err instanceof DatabaseConnectionError) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: err.message, code: err.code },
          { status: 503 }
        ),
      };
    }
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Unable to connect to the database. Please check the configuration." },
        { status: 503 }
      ),
    };
  }

  const dbUser = await User.findById(session.user.id)
    .select("name email role isActive isBlocked deletedAt mustResetPassword")
    .lean();

  if (!dbUser || dbUser.deletedAt) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required. Please sign in." },
        { status: 401 }
      ),
    };
  }

  if (!dbUser.isActive || dbUser.isBlocked) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Your account is blocked or inactive. Contact an administrator." },
        { status: 403 }
      ),
    };
  }

  const user: AuthenticatedUser = {
    id: String(dbUser._id),
    name: dbUser.name,
    email: dbUser.email,
    role: normalizeUserRole(dbUser.role),
    mustResetPassword: Boolean(dbUser.mustResetPassword),
  };

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "You do not have permission to perform this action." },
        { status: 403 }
      ),
    };
  }

  return { ok: true, user };
}
