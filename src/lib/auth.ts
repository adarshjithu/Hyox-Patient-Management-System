import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { authConfig } from "@/lib/auth.config";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/models/User";
import { checkRateLimit } from "@/lib/rate-limit";
import { consumeDemoToken, isDemoLoginEnabled } from "@/lib/demo-token";
import { recordAuditLog } from "@/services/audit.service";
import { normalizeUserRole } from "@/lib/permissions";
import type { UserRole } from "@/types";

class LoginFlowError extends CredentialsSignin {
  constructor(code: string) {
    super();
    this.code = code;
  }
}

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().optional(),
  demoToken: z.string().optional(),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  secret: process.env.AUTH_SECRET || "temporary-unconfigured-build-fallback-do-not-use",
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        demoToken: { label: "Demo Token", type: "text" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const email = parsed.data.email.toLowerCase();
        const rl = checkRateLimit(`auth:login:${email}`, 10, 60_000);
        if (!rl.allowed) {
          throw new LoginFlowError("TOO_MANY_ATTEMPTS");
        }

        await connectToDatabase();

        const user = await User.findOne({ email }).select("+passwordHash");
        if (!user || user.deletedAt) {
          await recordAuditLog({
            action: "AUTH_FAILED",
            entityType: "user",
            entityId: email,
            userEmail: email,
            details: "Invalid login attempt",
          });
          return null;
        }

        const usingDemoToken =
          Boolean(parsed.data.demoToken) && isDemoLoginEnabled();

        let isValid = false;
        if (usingDemoToken && parsed.data.demoToken) {
          isValid = consumeDemoToken(email, parsed.data.demoToken);
        } else if (parsed.data.password) {
          isValid = await bcrypt.compare(parsed.data.password, user.passwordHash);
        }

        if (!isValid) {
          await recordAuditLog({
            action: "AUTH_FAILED",
            entityType: "user",
            entityId: String(user._id),
            userId: String(user._id),
            userEmail: email,
            details: "Invalid credentials attempt",
          });
          return null;
        }

        if (!user.isActive || user.isBlocked) {
          await recordAuditLog({
            action: "AUTH_FAILED",
            entityType: "user",
            entityId: String(user._id),
            userId: String(user._id),
            userEmail: email,
            details: "Blocked user login attempt",
          });
          throw new LoginFlowError("ACCOUNT_BLOCKED");
        }

        const normalizedRole = normalizeUserRole(user.role);
        user.lastLoginAt = new Date();
        if (user.role !== normalizedRole) {
          user.role = normalizedRole;
        }
        await user.save();

        await recordAuditLog({
          action: "AUTH_LOGIN",
          entityType: "user",
          entityId: String(user._id),
          userId: String(user._id),
          userEmail: user.email,
          details: usingDemoToken
            ? "Demo sub-admin authenticated"
            : "User authenticated",
        });

        return {
          id: String(user._id),
          name: user.name,
          email: user.email,
          role: normalizedRole as UserRole,
        };
      },
    }),
  ],
});
