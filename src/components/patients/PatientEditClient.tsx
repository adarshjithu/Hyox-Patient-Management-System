"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { apiClient, extractApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { PageBreadcrumbBar } from "@/components/shared/PageBreadcrumbBar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface PatientEditProps {
  patient: {
    patientId: string;
    fullName: string;
    externalRegistrationNumber: string;
    dateOfBirth: string;
    sex: string;
    contactNumber: string;
    email: string;
    occupation: string;
    emergencyContactNumber: string;
    status: "draft" | "registered" | "archived";
  };
}

export function PatientEditClient({ patient }: PatientEditProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState(patient.fullName);
  const [externalReg, setExternalReg] = useState(
    patient.externalRegistrationNumber
  );
  const [dateOfBirth, setDateOfBirth] = useState(patient.dateOfBirth);
  const [sex, setSex] = useState(patient.sex);
  const [contactNumber, setContactNumber] = useState(patient.contactNumber);
  const [email, setEmail] = useState(patient.email);
  const [occupation, setOccupation] = useState(patient.occupation);
  const [emergencyContactNumber, setEmergencyContactNumber] = useState(
    patient.emergencyContactNumber
  );
  const [status, setStatus] = useState<"draft" | "registered" | "archived">(
    patient.status
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error("Full name is required.");
      return;
    }

    setSaving(true);
    try {
      await apiClient.patch(
        `/api/patients/${encodeURIComponent(patient.patientId)}`,
        {
          fullName: fullName.trim(),
          externalRegistrationNumber: externalReg.trim(),
          dateOfBirth,
          sex,
          contactNumber: contactNumber.trim(),
          email: email.trim(),
          occupation: occupation.trim(),
          emergencyContactNumber: emergencyContactNumber.trim(),
          status,
        }
      );

      toast.success("Patient details updated.");
      router.push(`/patients/${encodeURIComponent(patient.patientId)}`);
      router.refresh();
    } catch (err) {
      toast.error(
        extractApiError(
          err,
          "Unable to connect to the server. Please try again."
        ).message
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5 max-w-3xl">
      <PageBreadcrumbBar
        backHref={`/patients/${encodeURIComponent(patient.patientId)}`}
        items={[
          { label: "Patients", href: "/patients" },
          {
            label: patient.patientId,
            href: `/patients/${encodeURIComponent(patient.patientId)}`,
          },
          { label: "Edit" },
        ]}
      />

      <Card className="border-slate-200 bg-white">
        <CardHeader className="border-b border-slate-100 pb-3">
          <p className="text-xs font-semibold text-[#0e6f85]">
            Patient ID: {patient.patientId}
          </p>
          <CardTitle className="text-lg text-[#0f2942]">
            Edit Patient Details
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="fullName">
                  Patient Full Name <span className="text-red-600">*</span>
                </Label>
                <Input
                  id="fullName"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="externalReg">PEMA Registration Number</Label>
                <Input
                  id="externalReg"
                  value={externalReg}
                  onChange={(e) => setExternalReg(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="dob">Date of Birth</Label>
                <Input
                  id="dob"
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label>Sex</Label>
                <Select
                  value={sex}
                  onValueChange={(v) => setSex(v || "")}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select sex" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="contactNumber">Contact Number</Label>
                <Input
                  id="contactNumber"
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="occupation">Occupation</Label>
                <Input
                  id="occupation"
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="emergencyContact">
                  Emergency Contact Number
                </Label>
                <Input
                  id="emergencyContact"
                  value={emergencyContactNumber}
                  onChange={(e) => setEmergencyContactNumber(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label>Record Status</Label>
                <Select
                  value={status}
                  onValueChange={(v) =>
                    setStatus(
                      (v as "draft" | "registered" | "archived") || "registered"
                    )
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="registered">Registered</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <Link
                href={`/patients/${encodeURIComponent(patient.patientId)}`}
              >
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                <span>{saving ? "Saving..." : "Save Changes"}</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
