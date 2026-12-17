import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth-guard";
import { handleApiError } from "@/lib/api-error";
import { listPatients } from "@/services/patient.service";

export async function GET(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "registered";
    const ownership = searchParams.get("ownership") === "mine" ? "mine" : "all";
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortDir = searchParams.get("sortDir") === "asc" ? "asc" : "desc";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);

    const data = await listPatients({
      search,
      status,
      ownership,
      sortBy,
      sortDir,
      page,
      limit,
      user: authResult.user,
    });
    return NextResponse.json(data);
  } catch (err) {
    return handleApiError(err);
  }
}
