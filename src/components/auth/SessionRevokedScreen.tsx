"use client";

import { useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import { ShieldAlert, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function SessionRevokedScreen() {
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    void signOut({ callbackUrl: "/login" });
  }, []);

  return (
    <div className="min-h-screen bg-[#f6f8fb] flex items-center justify-center p-4">
      <Card className="w-full max-w-md border-slate-200 bg-white shadow-sm">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2 text-amber-700">
            <ShieldAlert className="size-5" />
            <CardTitle className="text-base">Account Access Suspended</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-slate-600">
          <p>
            Your account has been blocked or deactivated by an administrator. You are
            being signed out.
          </p>
          <Button
            variant="outline"
            size="sm"
            disabled={signingOut}
            onClick={() => {
              setSigningOut(true);
              void signOut({ callbackUrl: "/login" });
            }}
          >
            <LogOut className="size-4" />
            <span>{signingOut ? "Signing out..." : "Return to Sign In"}</span>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
