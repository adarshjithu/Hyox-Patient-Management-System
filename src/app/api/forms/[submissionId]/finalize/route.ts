import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth-guard";
import { handleApiError } from "@/lib/api-error";
import { updateFormSubmission } from "@/services/form.service";

const finalizeSchema = z.object({
  expectedRevision: z.number().int().min(1),
  formData: z.record(z.string(), z.unknown()),
  sessionNumber: z.number().int().min(1).nullable().optional(),
  courseRef: z.string().nullable().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ submissionId: string }> }
) {
  const authResult = await requireApiAuth(["admin", "sub_admin"]);
  if (!authResult.ok) return authResult.response;

  try {
    const { submissionId } = await context.params;
    const body = await request.json();

    const parsed = finalizeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid finalize payload." },
        { status: 400 }
      );
    }

    const updated = await updateFormSubmission(submissionId, {
      ...parsed.data,
      status: "completed",
      user: authResult.user,
    });

    return NextResponse.json(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
