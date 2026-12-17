"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ProtectedError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="py-12 flex items-center justify-center">
      <Card className="w-full max-w-md border-slate-200 bg-white">
        <CardHeader className="border-b border-slate-100 pb-3">
          <CardTitle className="text-base text-[#0f2942] flex items-center gap-2">
            <AlertTriangle className="size-4 text-amber-600" />
            <span>Unable to Load Clinical View</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5 space-y-4 text-sm text-slate-600">
          <p>
            {error.message ||
              "Unable to connect to the database or load the requested record. Please verify your configuration and try again."}
          </p>
          <div className="flex justify-end">
            <Button onClick={reset} size="sm">
              <RefreshCw className="size-3.5" />
              <span>Retry</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
