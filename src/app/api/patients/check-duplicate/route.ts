import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth-guard";
import { handleApiError } from "@/lib/api-error";
import { checkDuplicatePatients } from "@/services/record.service";

export async function GET(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  try {
    const { searchParams } = new URL(request.url);
    const matches = await checkDuplicatePatients({
      fullName: searchParams.get("fullName") || undefined,
      contactNumber: searchParams.get("contactNumber") || undefined,
      externalRegistrationNumber:
        searchParams.get("externalRegistrationNumber") || undefined,
      excludePatientId: searchParams.get("excludePatientId") || undefined,
    });
    return NextResponse.json({ matches });
  } catch (err) {
    return handleApiError(err);
  }
}
