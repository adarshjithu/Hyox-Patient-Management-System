import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth-guard";
import { handleApiError } from "@/lib/api-error";
import { isValidFormType } from "@/constants/forms";
import { FORM_TYPES } from "@/types";
import {
  createFormSubmission,
  listFormSubmissions,
} from "@/services/form.service";

const createFormRequestSchema = z.object({
  patientId: z.string().trim().nullable().optional(),
  formType: z.enum(FORM_TYPES),
  status: z.enum(["draft", "completed"]).default("draft"),
  formData: z.record(z.string(), z.unknown()),
  sessionNumber: z.number().int().min(1).nullable().optional(),
  courseRef: z.string().nullable().optional(),
  isAnonymous: z.boolean().optional(),
  isEquipmentOnly: z.boolean().optional(),
});

export async function GET(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  try {
    const { searchParams } = new URL(request.url);
    const patientId = searchParams.get("patientId") || undefined;
    const rawFormType = searchParams.get("formType") || undefined;
    const courseRef = searchParams.get("courseRef") || undefined;
    const rawSession = searchParams.get("sessionNumber");
    const status = searchParams.get("status") || undefined;

    if (rawFormType && !isValidFormType(rawFormType)) {
      return NextResponse.json({ error: "Invalid form type." }, { status: 400 });
    }

    const sessionNumber =
      rawSession && /^\d+$/.test(rawSession) ? parseInt(rawSession, 10) : undefined;

    const submissions = await listFormSubmissions({
      patientId,
      formType: rawFormType && isValidFormType(rawFormType) ? rawFormType : undefined,
      courseRef,
      sessionNumber,
      status,
      user: authResult.user,
    });

    return NextResponse.json({ submissions });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  try {
    const body = await request.json();
    const parsed = createFormRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid form submission request.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const created = await createFormSubmission({
      ...parsed.data,
      user: authResult.user,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
