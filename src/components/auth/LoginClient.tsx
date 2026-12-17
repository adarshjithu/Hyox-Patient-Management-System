"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { ShieldCheck, LockKeyhole, UserPlus, AlertCircle, LogIn } from "lucide-react";
import { toast } from "sonner";
import { apiClient, extractApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ROLE_LABELS: Record<"admin" | "sub_admin", string> = {
  admin: "Admin",
  sub_admin: "Sub Admin",
};

export function LoginClient({
  initialNeedsSetup,
  demoLoginEnabled = false,
}: {
  initialNeedsSetup: boolean;
  demoLoginEnabled?: boolean;
}) {
  const router = useRouter();
  const [needsSetup, setNeedsSetup] = useState(initialNeedsSetup);
  const [loading, setLoading] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<"admin" | "sub_admin" | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  // Login fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Setup fields
  const [setupName, setSetupName] = useState("");
  const [setupEmail, setSetupEmail] = useState("");
  const [setupPassword, setSetupPassword] = useState("");
  const [setupConfirmPassword, setSetupConfirmPassword] = useState("");
  const [setupRole, setSetupRole] = useState<"admin" | "sub_admin">("admin");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
      });

      if (res?.error) {
        if (
          res.code === "TOO_MANY_ATTEMPTS" ||
          res.error.includes("TOO_MANY_ATTEMPTS")
        ) {
          setError("Too many login attempts. Please wait a minute and try again.");
        } else if (
          res.code === "ACCOUNT_BLOCKED" ||
          res.error.includes("ACCOUNT_BLOCKED")
        ) {
          setError("Your account has been blocked. Contact an administrator.");
        } else {
          setError("Invalid email or password.");
        }
        return;
      }

      toast.success("Signed in successfully");
      router.push("/records");
      router.refresh();
    } catch {
      setError("Unable to sign in right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleInitialSetup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (setupPassword.length < 10) {
      setError("Password must be at least 10 characters long.");
      return;
    }
    if (setupPassword !== setupConfirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await apiClient.post("/api/auth/setup", {
        name: setupName.trim(),
        email: setupEmail.trim(),
        password: setupPassword,
        role: setupRole,
      });

      toast.success("Administrator account created. Signing you in...");
      const signInRes = await signIn("credentials", {
        email: setupEmail.trim(),
        password: setupPassword,
        redirect: false,
      });

      if (signInRes?.error) {
        setNeedsSetup(false);
        setEmail(setupEmail.trim());
        return;
      }

      router.push("/records");
      router.refresh();
    } catch (err) {
      setError(
        extractApiError(
          err,
          "Unable to complete setup. Check server and database connection."
        ).message
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin(role: "admin" | "sub_admin") {
    setError(null);
    setDemoLoadingRole(role);
    try {
      const { data } = await apiClient.post<{
        email: string;
        role: "admin" | "sub_admin";
        demoToken: string;
      }>("/api/auth/demo", { role });
      if (!data?.demoToken) {
        setError("Unable to start demo session.");
        return;
      }

      const signInRes = await signIn("credentials", {
        email: data.email,
        demoToken: data.demoToken,
        redirect: false,
      });

      if (signInRes?.error) {
        setError("Demo sign-in failed. Please try again.");
        return;
      }

      toast.success(
        role === "admin"
          ? "Signed in as Demo Admin"
          : "Signed in as Demo Sub Admin"
      );
      router.push("/records");
      router.refresh();
    } catch (err) {
      setError(
        extractApiError(err, "Unable to connect to the server for demo login.")
          .message
      );
    } finally {
      setDemoLoadingRole(null);
    }
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#e6f4f7_0%,_#f4f7fa_55%)] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center space-y-1">
          <div className="inline-flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-[#0f2d46] to-[#0e6f85] text-white font-bold text-sm tracking-wider shadow-sm mb-2">
            HP
          </div>
          <h1 className="text-2xl font-bold text-[#0f2942] tracking-tight">
            HYOX PEMA
          </h1>
          <p className="text-xs font-semibold text-[#0e6f85] uppercase tracking-wider">
            Patient Record System
          </p>
        </div>

        <Card className="border-slate-200/90 shadow-md overflow-hidden bg-white">
          <div className="h-1 bg-gradient-to-r from-[#0f2d46] via-[#0e6f85] to-teal-500" />
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              {needsSetup ? (
                <UserPlus className="size-4 text-[#0e6f85]" />
              ) : (
                <LockKeyhole className="size-4 text-[#0e6f85]" />
              )}
              <CardTitle className="text-base text-[#0f2942]">
                {needsSetup
                  ? "Initial System Setup"
                  : "Authorized Clinical Sign In"}
              </CardTitle>
            </div>
            <CardDescription className="text-xs">
              {needsSetup
                ? "Create the first authorized administrator or clinician account to secure this installation."
                : "Sign in with your authorized HYOX PEMA staff credentials."}
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-5">
            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {needsSetup ? (
              <form onSubmit={handleInitialSetup} className="space-y-3.5">
                <div className="space-y-1">
                  <Label htmlFor="setup-name">Full Name</Label>
                  <Input
                    id="setup-name"
                    required
                    value={setupName}
                    onChange={(e) => setSetupName(e.target.value)}
                    placeholder="Dr. / Staff Full Name"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="setup-email">Work Email</Label>
                  <Input
                    id="setup-email"
                    type="email"
                    required
                    value={setupEmail}
                    onChange={(e) => setSetupEmail(e.target.value)}
                    placeholder="clinician@example.com"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Role</Label>
                  <Select
                    value={setupRole}
                    onValueChange={(v) =>
                      setSetupRole((v as "admin" | "sub_admin") || "admin")
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue>{ROLE_LABELS[setupRole]}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="sub_admin">Sub Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="setup-password">Password (min 10 characters)</Label>
                  <Input
                    id="setup-password"
                    type="password"
                    required
                    minLength={10}
                    value={setupPassword}
                    onChange={(e) => setSetupPassword(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="setup-confirm">Confirm Password</Label>
                  <Input
                    id="setup-confirm"
                    type="password"
                    required
                    minLength={10}
                    value={setupConfirmPassword}
                    onChange={(e) => setSetupConfirmPassword(e.target.value)}
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={loading || demoLoadingRole !== null}
                >
                  {loading ? "Creating Account..." : "Create Initial Account & Sign In"}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="staff@example.com"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={loading || demoLoadingRole !== null}
                >
                  {loading ? "Signing In..." : "Sign In"}
                </Button>
              </form>
            )}

            {demoLoginEnabled && (
              <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    disabled={loading || demoLoadingRole !== null}
                    onClick={() => handleDemoLogin("admin")}
                  >
                    <LogIn className="size-4" />
                    <span>
                      {demoLoadingRole === "admin"
                        ? "Signing in..."
                        : "Demo Admin Login"}
                    </span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    disabled={loading || demoLoadingRole !== null}
                    onClick={() => handleDemoLogin("sub_admin")}
                  >
                    <LogIn className="size-4" />
                    <span>
                      {demoLoadingRole === "sub_admin"
                        ? "Signing in..."
                        : "Demo Sub Admin Login"}
                    </span>
                  </Button>
                </div>
                <p className="text-[11px] text-center text-slate-500">
                  Development testing access only. Disabled automatically in production.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
          <ShieldCheck className="size-3.5 text-[#0e6f85]" />
          <span>Authorized clinical personnel only. Access is audited.</span>
        </div>
      </div>
    </div>
  );
}
