import crypto from "crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  connectToDatabase,
  DatabaseConfigError,
  DatabaseConnectionError,
} from "@/lib/mongodb";
import { User } from "@/models/User";
import { checkRateLimit } from "@/lib/rate-limit";
import { isDemoLoginEnabled, issueDemoToken } from "@/lib/demo-token";

const DEMO_ACCOUNTS = {
  admin: {
    email: "demo-admin@hyox-pema.local",
    name: "Demo Admin",
    role: "admin" as const,
  },
  sub_admin: {
    email: "demo@hyox-pema.local",
    name: "Demo Sub Admin",
    role: "sub_admin" as const,
  },
};

const demoRequestSchema = z.object({
  role: z.enum(["admin", "sub_admin"]).default("sub_admin"),
});

export async function POST(request: Request) {
  if (!isDemoLoginEnabled()) {
    return NextResponse.json(
      { error: "Demo login is disabled in production." },
      { status: 403 }
    );
  }

  const ip = request.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`auth:demo:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many demo login attempts. Please wait a moment." },
      { status: 429 }
    );
  }

  try {
    let body: unknown = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const parsed = demoRequestSchema.safeParse(body);
    const targetRole = parsed.success ? parsed.data.role : "sub_admin";
    const account = DEMO_ACCOUNTS[targetRole];

    await connectToDatabase();

    let user = await User.findOne({ email: account.email });
    if (!user) {
      const randomPassword = crypto.randomBytes(32).toString("hex");
      const passwordHash = await bcrypt.hash(randomPassword, 12);
      user = await User.create({
        name: account.name,
        email: account.email,
        passwordHash,
        role: account.role,
        isActive: true,
        isBlocked: false,
      });
    } else if (user.deletedAt || !user.isActive || user.isBlocked) {
      return NextResponse.json(
        { error: "Demo account is inactive or blocked." },
        { status: 403 }
      );
    } else if (user.role !== account.role) {
      user.role = account.role;
      await user.save();
    }

    const demoToken = issueDemoToken(account.email);
    return NextResponse.json({
      email: account.email,
      role: account.role,
      demoToken,
    });
  } catch (err) {
    if (err instanceof DatabaseConfigError || err instanceof DatabaseConnectionError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "Unable to initialize demo login." },
      { status: 500 }
    );
  }
}
