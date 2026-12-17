import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/lib/mongodb";

export const dynamic = "force-dynamic";

export async function GET() {
  const health = await checkDatabaseHealth();
  return NextResponse.json(
    {
      status: health.ok ? "ok" : "error",
      database: {
        configured: health.configured,
        connected: health.ok,
        errorCode: health.errorCode,
        message: health.message,
      },
      timestamp: new Date().toISOString(),
    },
    { status: health.ok ? 200 : 503 }
  );
}
