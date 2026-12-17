"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface PaginationControlsProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  itemLabel?: string;
  onPageChange: (nextPage: number) => void;
  onLimitChange: (nextLimit: number) => void;
}

function getPageNumbers(current: number, totalPages: number): Array<number | "..."> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: Array<number | "..."> = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(totalPages - 1, current + 1);

  if (left > 2) pages.push("...");
  for (let p = left; p <= right; p += 1) {
    pages.push(p);
  }
  if (right < totalPages - 1) pages.push("...");
  pages.push(totalPages);
  return pages;
}

export function PaginationControls({
  page,
  totalPages,
  total,
  limit,
  itemLabel = "items",
  onPageChange,
  onLimitChange,
}: PaginationControlsProps) {
  if (total === 0) return null;

  const start = (page - 1) * limit + 1;
  const end = Math.min(total, page * limit);
  const pageNumbers = getPageNumbers(page, totalPages);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-slate-200/90 bg-white px-4 py-3 text-xs text-slate-600 shadow-2xs">
      <div className="flex flex-wrap items-center gap-3">
        <span>
          Showing{" "}
          <strong className="font-semibold text-[#0f2942]">
            {start}–{end}
          </strong>{" "}
          of{" "}
          <strong className="font-semibold text-[#0f2942]">{total}</strong>{" "}
          {itemLabel}
        </span>

        <div className="flex items-center gap-1.5">
          <span className="text-slate-400">·</span>
          <Select
            value={String(limit)}
            onValueChange={(val) => {
              const num = parseInt(val || "10", 10);
              if (Number.isFinite(num)) onLimitChange(num);
            }}
          >
            <SelectTrigger size="sm" className="h-7 w-28 bg-slate-50/70 border-slate-200 text-xs">
              <SelectValue>{limit} / page</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10 / page</SelectItem>
              <SelectItem value="20">20 / page</SelectItem>
              <SelectItem value="50">50 / page</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex items-center gap-1 flex-wrap">
        <Button
          type="button"
          variant="outline"
          size="xs"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
        >
          <ChevronLeft className="size-3.5" />
          <span>Previous</span>
        </Button>

        {pageNumbers.map((entry, idx) =>
          entry === "..." ? (
            <span key={`ellipsis-${idx}`} className="px-1.5 text-slate-400">
              ...
            </span>
          ) : (
            <Button
              key={entry}
              type="button"
              variant={entry === page ? "default" : "outline"}
              size="xs"
              onClick={() => onPageChange(entry)}
              className={cn(
                "min-w-7 px-2",
                entry === page && "bg-[#0d737f] text-white hover:bg-[#0a5e68]"
              )}
            >
              {entry}
            </Button>
          )
        )}

        <Button
          type="button"
          variant="outline"
          size="xs"
          disabled={page >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        >
          <span>Next</span>
          <ChevronRight className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}
