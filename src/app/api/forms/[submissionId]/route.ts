import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth-guard";
import { handleApiError } from "@/lib/api-error";
import {
  getFormSubmissionById,
  updateFormSubmission,
} from "@/services/form.service";

const updateFormRequestSchema = z.object({
  status: z.enum(["draft", "completed"]),
  expectedRevision: z.number().int().min(1),
  formData: z.record(z.string(), z.unknown()),
  sessionNumber: z.number().int().min(1).nullable().optional(),
  courseRef: z.string().nullable().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ submissionId: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  try {
    const { submissionId } = await context.params;
    const data = await getFormSubmissionById(submissionId);
    if (!data) {
      return NextResponse.json(
        { error: "Form submission not found." },
        { status: 404 }
      );
    }
    return NextResponse.json(data);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ submissionId: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  try {
    const { submissionId } = await context.params;
    const body = await request.json();

    const parsed = updateFormRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid form update payload.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const updated = await updateFormSubmission(submissionId, {
      ...parsed.data,
      user: authResult.user,
    });

    return NextResponse.json(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
