import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth-guard";
import { handleApiError } from "@/lib/api-error";
import { getRecordWorkspace } from "@/services/record.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ patientId: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  try {
    const { patientId } = await context.params;
    const workspace = await getRecordWorkspace(patientId, authResult.user);

    if (!workspace) {
      return NextResponse.json(
        { error: "Patient record not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(workspace);
  } catch (err) {
    return handleApiError(err);
  }
}
