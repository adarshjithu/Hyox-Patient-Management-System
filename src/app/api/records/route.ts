import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth-guard";
import { checkRateLimit } from "@/lib/rate-limit";
import { handleApiError } from "@/lib/api-error";
import { createNewRecord, listRecords } from "@/services/record.service";

const createRecordSchema = z.object({
  externalRegistrationNumber: z.string().trim().max(80).optional(),
});

export async function GET(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "all";
    const ownership = searchParams.get("ownership") === "mine" ? "mine" : "all";
    const sortDir = searchParams.get("sortDir") === "desc" ? "desc" : "asc";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);

    const data = await listRecords({
      search,
      status,
      ownership,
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

export async function POST(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;

  const rl = checkRateLimit(`records:create:${authResult.user.id}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment before creating another record." },
      { status: 429 }
    );
  }

  try {
    let body: unknown = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const parsed = createRecordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload" },
        { status: 400 }
      );
    }

    const created = await createNewRecord({
      user: authResult.user,
      externalRegistrationNumber: parsed.data.externalRegistrationNumber,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
