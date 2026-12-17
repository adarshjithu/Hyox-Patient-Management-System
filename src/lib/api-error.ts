import { NextResponse } from "next/server";
import { DatabaseConfigError, DatabaseConnectionError } from "@/lib/mongodb";
import { ServiceError } from "@/services/form.service";

export function handleApiError(err: unknown) {
  if (err instanceof DatabaseConfigError || err instanceof DatabaseConnectionError) {
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: 503 }
    );
  }
  if (err instanceof ServiceError) {
    return NextResponse.json(
      { error: err.message, details: err.details },
      { status: err.statusCode }
    );
  }
  if (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: number }).code === 11000
  ) {
    return NextResponse.json(
      { error: "Duplicate record detected. Please retry or check existing records." },
      { status: 409 }
    );
  }
  return NextResponse.json(
    { error: "An unexpected server error occurred. Please try again." },
    { status: 500 }
  );
}
