import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth-guard";
import { handleApiError } from "@/lib/api-error";
import { createAdminUser, listAdminUsers } from "@/services/user.service";

const createUserSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
  email: z.string().trim().email("Enter a valid email address"),
  role: z.enum(["admin", "sub_admin"]).default("sub_admin"),
  password: z
    .string()
    .min(10, "Password must be at least 10 characters")
    .max(128)
    .optional()
    .or(z.literal("")),
});

export async function GET(request: Request) {
  const authResult = await requireApiAuth(["admin"]);
  if (!authResult.ok) return authResult.response;

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const role = searchParams.get("role") || "all";
    const status = searchParams.get("status") || "all";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);

    const data = await listAdminUsers({
      search,
      role,
      status,
      excludeUserId: authResult.user.id,
      page,
      limit,
    });

    return NextResponse.json(data);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  const authResult = await requireApiAuth(["admin"]);
  if (!authResult.ok) return authResult.response;

  try {
    const body = await request.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await createAdminUser({
      name: parsed.data.name,
      email: parsed.data.email,
      role: parsed.data.role,
      password: parsed.data.password || undefined,
      actor: authResult.user,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
