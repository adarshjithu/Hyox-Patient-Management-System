"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Database, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient, extractApiError } from "@/lib/api-client";

interface DatabaseConfigScreenProps {
  title?: string;
  message?: string;
  errorCode?: string;
}

export function DatabaseConfigScreen({
  title = "Database Configuration Required",
  message = "Unable to connect to the database. Please check the configuration.",
  errorCode,
}: DatabaseConfigScreenProps) {
  const router = useRouter();
  const [checking, setChecking] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  async function handleRetry() {
    setChecking(true);
    setStatusMessage(null);
    try {
      await apiClient.get("/api/health", {
        headers: { "Cache-Control": "no-store" },
      });
      router.refresh();
      window.location.reload();
      return;
    } catch (err) {
      const apiErr = extractApiError(
        err,
        "Database is still unavailable. Verify MONGODB_URI and network access."
      );
      setStatusMessage(apiErr.message);
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-lg border-slate-200 shadow-sm">
        <CardHeader className="border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
              <Database className="size-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0e6f85]">
                HYOX PEMA – Patient Record System
              </p>
              <CardTitle className="text-lg text-[#0f2942]">{title}</CardTitle>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-5 text-sm text-slate-700">
          <div className="flex items-start gap-2.5 rounded-md border border-amber-200 bg-amber-50/70 p-3 text-amber-900">
            <AlertTriangle className="size-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-medium">{message}</p>
              {errorCode === "MONGODB_URI_MISSING" && (
                <p className="text-xs text-amber-800">
                  <code>MONGODB_URI</code> in <code>.env.local</code> is currently empty.
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2 rounded-md border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
            <p className="font-semibold text-[#0f2942]">Setup Instructions:</p>
            <ol className="list-decimal pl-4 space-y-1">
              <li>
                Open <code>.env.local</code> in the project root directory.
              </li>
              <li>
                Paste your MongoDB Atlas connection string into{" "}
                <code>MONGODB_URI=</code>.
              </li>
              <li>
                Confirm <code>MONGODB_DB_NAME=hyox_patient_records</code> and{" "}
                <code>AUTH_SECRET</code> are set.
              </li>
              <li>Restart the development server and click Retry Connection below.</li>
            </ol>
          </div>

          {statusMessage && (
            <p className="text-xs text-red-600 font-medium">{statusMessage}</p>
          )}

          <div className="flex justify-end">
            <Button onClick={handleRetry} disabled={checking}>
              <RefreshCw className={`size-4 ${checking ? "animate-spin" : ""}`} />
              {checking ? "Checking Connection..." : "Retry Connection"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
