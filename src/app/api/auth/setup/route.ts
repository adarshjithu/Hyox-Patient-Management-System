import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import {
  connectToDatabase,
  DatabaseConfigError,
  DatabaseConnectionError,
} from "@/lib/mongodb";
import { User } from "@/models/User";
import { checkRateLimit } from "@/lib/rate-limit";
import { recordAuditLog } from "@/services/audit.service";

const setupUserSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
  email: z.string().trim().email("Enter a valid email address"),
  password: z
    .string()
    .min(10, "Password must be at least 10 characters")
    .max(128),
  role: z.enum(["admin", "sub_admin"]).default("admin"),
});

export async function GET() {
  try {
    await connectToDatabase();
    const userCount = await User.countDocuments();
    return NextResponse.json({
      dbReady: true,
      needsInitialSetup: userCount === 0,
    });
  } catch (err) {
    if (err instanceof DatabaseConfigError) {
      return NextResponse.json(
        { dbReady: false, code: err.code, message: err.message },
        { status: 503 }
      );
    }
    if (err instanceof DatabaseConnectionError) {
      return NextResponse.json(
        { dbReady: false, code: err.code, message: err.message },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { dbReady: false, message: "Unable to connect to the database. Please check the configuration." },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`auth:setup:${ip}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many setup attempts. Please wait and try again." },
      { status: 429 }
    );
  }

  try {
    await connectToDatabase();

    const existingCount = await User.countDocuments();
    if (existingCount > 0) {
      return NextResponse.json(
        { error: "Initial setup is already complete. Sign in with an existing account." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = setupUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const created = await User.create({
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      passwordHash,
      role: parsed.data.role,
      isActive: true,
    });

    await recordAuditLog({
      action: "AUTH_SETUP",
      entityType: "user",
      entityId: String(created._id),
      userId: String(created._id),
      userEmail: created.email,
      details: `Initial ${created.role} account created`,
    });

    return NextResponse.json(
      {
        message: "Initial user account created successfully.",
        user: {
          id: String(created._id),
          name: created.name,
          email: created.email,
          role: created.role,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof DatabaseConfigError || err instanceof DatabaseConnectionError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "Unable to create initial user account." },
      { status: 500 }
    );
  }
}
