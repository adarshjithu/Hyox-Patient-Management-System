import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth-guard";
import { handleApiError } from "@/lib/api-error";
import { exportPatientsData } from "@/services/patient.service";

export async function GET(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  try {
    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope") === "whole" ? "whole" : "basic";
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "registered";
    const ownership = searchParams.get("ownership") === "mine" ? "mine" : "all";
    const dateFrom = searchParams.get("dateFrom") || undefined;
    const dateTo = searchParams.get("dateTo") || undefined;

    const entries = await exportPatientsData({
      scope,
      search,
      status,
      ownership,
      dateFrom,
      dateTo,
      user: authResult.user,
    });

    return NextResponse.json({ entries });
  } catch (err) {
    return handleApiError(err);
  }
}
