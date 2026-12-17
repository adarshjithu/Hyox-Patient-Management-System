import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth-guard";
import { handleApiError } from "@/lib/api-error";
import {
  getAdminUserById,
  softDeleteAdminUser,
  updateAdminUser,
} from "@/services/user.service";

const updateUserSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120).optional(),
  email: z.string().trim().email("Enter a valid email address").optional(),
  role: z.enum(["admin", "sub_admin"]).optional(),
  isBlocked: z.boolean().optional(),
  regeneratePassword: z.boolean().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ userId: string }> }
) {
  const authResult = await requireApiAuth(["admin"]);
  if (!authResult.ok) return authResult.response;

  try {
    const { userId } = await context.params;
    const details = await getAdminUserById(userId);
    if (!details) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }
    return NextResponse.json(details);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ userId: string }> }
) {
  const authResult = await requireApiAuth(["admin"]);
  if (!authResult.ok) return authResult.response;

  try {
    const { userId } = await context.params;
    const body = await request.json();
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const updated = await updateAdminUser(userId, parsed.data, authResult.user);
    if (!updated) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    return NextResponse.json(updated);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ userId: string }> }
) {
  const authResult = await requireApiAuth(["admin"]);
  if (!authResult.ok) return authResult.response;

  try {
    const { userId } = await context.params;
    const result = await softDeleteAdminUser(userId, authResult.user);
    if (!result) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
