import type { NextAuthConfig } from "next-auth";
import type { UserRole } from "@/types";
import { normalizeUserRole } from "@/lib/permissions";

export const authConfig: NextAuthConfig = {
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8 hours clinical shift session
  },
  trustHost: true,
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.role = normalizeUserRole((user as { role?: string }).role);
        token.name = user.name;
        token.email = user.email;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        (session.user as { role?: UserRole }).role = normalizeUserRole(
          token.role as string | undefined
        );
      }
      return session;
    },
  },
  providers: [],
};
