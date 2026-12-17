import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth-guard";
import { handleApiError } from "@/lib/api-error";
import { amendFormRequestSchema } from "@/validations";
import { amendFormSubmission } from "@/services/form.service";

export async function POST(
  request: Request,
  context: { params: Promise<{ submissionId: string }> }
) {
  const authResult = await requireApiAuth(["admin", "sub_admin"]);
  if (!authResult.ok) return authResult.response;

  try {
    const { submissionId } = await context.params;
    const body = await request.json();

    const parsed = amendFormRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Amendment validation failed.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const amended = await amendFormSubmission(submissionId, {
      ...parsed.data,
      user: authResult.user,
    });

    return NextResponse.json(amended);
  } catch (err) {
    return handleApiError(err);
  }
}
