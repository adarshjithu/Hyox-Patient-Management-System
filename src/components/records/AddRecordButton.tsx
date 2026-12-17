"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { apiClient, extractApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function AddRecordButton({
  className,
  label = "Add New Record",
}: {
  className?: string;
  label?: string;
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const inFlightRef = useRef(false);

  async function handleCreateRecord() {
    if (inFlightRef.current || creating) return;
    inFlightRef.current = true;
    setCreating(true);

    try {
      const { data } = await apiClient.post<{ patientId: string }>(
        "/api/records",
        {}
      );

      toast.success(`Created patient record ${data.patientId}`);
      router.push(`/records/${encodeURIComponent(data.patientId)}`);
      router.refresh();
    } catch (err) {
      toast.error(
        extractApiError(
          err,
          "Unable to create a new patient record. Please check the database connection."
        ).message
      );
    } finally {
      inFlightRef.current = false;
      setCreating(false);
    }
  }

  return (
    <Button
      type="button"
      onClick={handleCreateRecord}
      disabled={creating}
      className={cn(
        "h-9 bg-[#0d737f] hover:bg-[#0a5e68] text-white text-[13px] font-medium rounded-lg shadow-xs px-4",
        className
      )}
    >
      {creating ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <Plus className="size-4" />
      )}
      <span>{creating ? "Creating Record..." : label}</span>
    </Button>
  );
}
