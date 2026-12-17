"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, UserCheck, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { apiClient, extractApiError } from "@/lib/api-client";

interface DuplicateMatch {
  _id: string;
  patientId: string;
  fullName: string;
  contactNumber: string;
  email: string;
  externalRegistrationNumber: string;
  status: "draft" | "registered" | "archived";
}

export function DuplicateCheckDialog() {
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [externalReg, setExternalReg] = useState("");
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [matches, setMatches] = useState<DuplicateMatch[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSearching(true);
    try {
      const params: Record<string, string> = {};
      if (fullName.trim()) params.fullName = fullName.trim();
      if (contactNumber.trim()) params.contactNumber = contactNumber.trim();
      if (externalReg.trim())
        params.externalRegistrationNumber = externalReg.trim();

      const { data } = await apiClient.get<{ matches?: DuplicateMatch[] }>(
        "/api/patients/check-duplicate",
        { params }
      );
      setMatches(data.matches || []);
      setSearched(true);
    } catch (err) {
      setError(
        extractApiError(err, "Unable to search existing patients.").message
      );
    } finally {
      setSearching(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="outline"
            type="button"
            className="h-9 px-3.5 text-[13px] font-medium text-[#0f2942] bg-white border-slate-200 rounded-lg shadow-2xs hover:bg-slate-50"
          >
            <UserCheck className="size-4 text-[#0f2942]" />
            <span>Check Existing Patient</span>
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Check Existing Patients</DialogTitle>
          <DialogDescription>
            Search by name, contact number, or PEMA registration number before
            creating a new record to avoid duplicate patient files.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSearch} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="dup-name" className="text-xs">
                Patient Name
              </Label>
              <Input
                id="dup-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Ananya Rao"
                className="h-8 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="dup-contact" className="text-xs">
                Contact Number
              </Label>
              <Input
                id="dup-contact"
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                placeholder="e.g. 9876543210"
                className="h-8 text-sm"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="dup-ext" className="text-xs">
              Existing PEMA Registration Number
            </Label>
            <Input
              id="dup-ext"
              value={externalReg}
              onChange={(e) => setExternalReg(e.target.value)}
              placeholder="Optional external registration number"
              className="h-8 text-sm"
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={searching}>
              {searching ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Search className="size-3.5" />
              )}
              <span>{searching ? "Searching..." : "Search Patients"}</span>
            </Button>
          </div>
        </form>

        {error && <p className="text-xs text-red-600">{error}</p>}

        {searched && (
          <div className="border-t border-slate-200 pt-3 space-y-2 max-h-60 overflow-y-auto">
            {matches.length === 0 ? (
              <p className="text-xs text-slate-600">
                No matching existing patient records found. You may safely create a
                new record.
              </p>
            ) : (
              matches.map((m) => (
                <div
                  key={m._id}
                  className="flex items-center justify-between gap-2 rounded-md border border-slate-200 p-2.5 text-xs bg-slate-50"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#e1effb] text-[#0f2942]">
                        {m.patientId}
                      </span>
                      <StatusBadge
                        variant={m.status}
                        label={
                          m.status === "registered"
                            ? "Registered"
                            : m.status === "archived"
                              ? "Archived"
                              : "Draft"
                        }
                      />
                    </div>
                    <p className="font-medium text-slate-800">
                      {m.fullName || "Unnamed Patient – Draft"}
                    </p>
                    <p className="text-slate-500">
                      {[m.contactNumber, m.externalRegistrationNumber]
                        .filter(Boolean)
                        .join(" · ") || "No contact details recorded"}
                    </p>
                  </div>
                  <Link href={`/records/${encodeURIComponent(m.patientId)}`}>
                    <Button size="xs" variant="outline" onClick={() => setOpen(false)}>
                      <span>Open</span>
                      <ExternalLink className="size-3" />
                    </Button>
                  </Link>
                </div>
              ))
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
