import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth-guard";
import { handleApiError } from "@/lib/api-error";
import { patientUpdateSchema } from "@/validations";
import {
  getPatientDetails,
  updatePatientDetails,
} from "@/services/patient.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ patientId: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  try {
    const { patientId } = await context.params;
    const details = await getPatientDetails(patientId, authResult.user);

    if (!details) {
      return NextResponse.json({ error: "Patient not found." }, { status: 404 });
    }

    return NextResponse.json(details);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ patientId: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  try {
    const { patientId } = await context.params;
    const body = await request.json();

    const parsed = patientUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const updated = await updatePatientDetails(
      patientId,
      parsed.data,
      authResult.user
    );
    if (!updated) {
      return NextResponse.json({ error: "Patient not found." }, { status: 404 });
    }

    return NextResponse.json({ patient: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
