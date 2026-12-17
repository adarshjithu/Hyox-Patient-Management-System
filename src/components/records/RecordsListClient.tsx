"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  FolderOpen,
  Layers,
  Search,
  User as UserIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PageBreadcrumbBar } from "@/components/shared/PageBreadcrumbBar";
import { AddRecordButton } from "@/components/records/AddRecordButton";
import { DuplicateCheckDialog } from "@/components/records/DuplicateCheckDialog";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { apiClient, extractApiError } from "@/lib/api-client";
import { formatDate } from "@/lib/utils";
import type { RecordListItem } from "@/services/record.service";

interface RecordsResponse {
  items: RecordListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const RECORD_STATUS_LABELS: Record<string, string> = {
  all: "All Statuses",
  draft: "Draft",
  registered: "Registered",
  archived: "Archived",
};

const SORT_DIR_LABELS: Record<"asc" | "desc", string> = {
  asc: "First Created",
  desc: "Newest First",
};

const RECORD_OWNERSHIP_LABELS: Record<"all" | "mine", string> = {
  all: "All Records",
  mine: "My Own Records",
};

export function RecordsListClient({
  initialData,
}: {
  initialData: RecordsResponse;
}) {
  const [fetchedData, setFetchedData] = useState<RecordsResponse | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [ownership, setOwnership] = useState<"all" | "mine">("all");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const prevQueryRef = useRef({
    search: "",
    status: "all",
    ownership: "all" as "all" | "mine",
    sortDir: "asc" as "asc" | "desc",
    page: 1,
    limit: 10,
  });

  const data = fetchedData ?? initialData;

  const fetchRecords = useCallback(
    async (
      nextSearch: string,
      nextStatus: string,
      nextOwnership: "all" | "mine",
      nextSortDir: "asc" | "desc",
      nextPage: number,
      nextLimit: number
    ) => {
      setLoading(true);
      setError(null);
      try {
        const { data: json } = await apiClient.get<RecordsResponse>("/api/records", {
          params: {
            search: nextSearch,
            status: nextStatus,
            ownership: nextOwnership,
            sortDir: nextSortDir,
            page: nextPage,
            limit: nextLimit,
          },
          headers: { "Cache-Control": "no-store" },
        });
        setFetchedData(json);
      } catch (err) {
        setError(
          extractApiError(
            err,
            "Unable to load patient records. Check your connection."
          ).message
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const prev = prevQueryRef.current;
    if (
      prev.search === search &&
      prev.status === status &&
      prev.ownership === ownership &&
      prev.sortDir === sortDir &&
      prev.page === page &&
      prev.limit === limit
    ) {
      return;
    }
    prevQueryRef.current = { search, status, ownership, sortDir, page, limit };
    const timer = setTimeout(() => {
      fetchRecords(search, status, ownership, sortDir, page, limit);
    }, 220);
    return () => clearTimeout(timer);
  }, [search, status, ownership, sortDir, page, limit, fetchRecords]);

  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <PageBreadcrumbBar items={[{ label: "Records" }]} />

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#e3f4f2] text-[#0d737f]">
            <FolderOpen className="size-5" />
          </div>
          <div>
            <h1 className="text-[26px] leading-tight font-bold tracking-tight text-[#0f2942]">
              Records
            </h1>
            <p className="text-[13px] text-slate-500 mt-0.5">
              Patient record workspaces and clinical HBOT form documentation
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <DuplicateCheckDialog />
          <AddRecordButton />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="size-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by Patient ID, name, contact number, email, or registration no..."
            className="pl-10 h-10 text-[13px] placeholder:text-slate-400 bg-white border-slate-200 rounded-lg shadow-2xs"
          />
        </div>
        <Select
          value={status}
          onValueChange={(v) => {
            setStatus(v || "all");
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-48 h-10 text-[13px] font-medium text-[#0f2942] bg-white border-slate-200 rounded-lg shadow-2xs">
            <SelectValue>{RECORD_STATUS_LABELS[status] || "All Statuses"}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="registered">Registered</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={ownership}
          onValueChange={(v) => {
            setOwnership(v === "mine" ? "mine" : "all");
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-44 h-10 text-[13px] font-medium text-[#0f2942] bg-white border-slate-200 rounded-lg shadow-2xs">
            <SelectValue>{RECORD_OWNERSHIP_LABELS[ownership]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Records</SelectItem>
            <SelectItem value="mine">My Own Records</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={sortDir}
          onValueChange={(v) => {
            setSortDir(v === "desc" ? "desc" : "asc");
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-44 h-10 text-[13px] font-medium text-[#0f2942] bg-white border-slate-200 rounded-lg shadow-2xs">
            <SelectValue>{SORT_DIR_LABELS[sortDir]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="asc">First Created</SelectItem>
            <SelectItem value="desc">Newest First</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Records List */}
      {loading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Card key={idx} className="border-slate-200">
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-72" />
                </div>
                <Skeleton className="h-8 w-28" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <Card className="border-slate-200 border-dashed">
          <CardContent className="py-12 px-4 flex flex-col items-center justify-center text-center space-y-3">
            <div className="h-11 w-11 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
              <FolderOpen className="size-5" />
            </div>
            <p className="text-sm font-medium text-slate-700">
              No records found. Create a new record to get started.
            </p>
            <AddRecordButton />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {data.items.map((item) => {
            const displayName = item.fullName
              ? item.fullName
              : "Unnamed Patient – Draft";

            return (
              <Link
                key={item._id}
                href={`/records/${encodeURIComponent(item.patientId)}`}
                className="block group"
              >
                <Card className="py-2.5 border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,41,66,0.03)] transition-all duration-150 hover:border-[#0d737f]/50 hover:shadow-sm bg-white">
                  <CardContent className="px-4 py-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                      <span className="text-[12.5px] font-semibold px-3 py-1 rounded-md bg-[#e5f1fb] text-[#0f2942] shrink-0 tracking-tight">
                        {item.patientId}
                      </span>

                      <div className="hidden sm:block h-9 w-px bg-slate-200/80 shrink-0" />

                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-semibold text-[14.5px] leading-snug text-[#0f2942] group-hover:text-[#0d737f] transition-colors truncate">
                            {displayName}
                          </span>
                          <StatusBadge
                            variant={item.status}
                            label={
                              item.status === "registered"
                                ? "Registered"
                                : item.status === "archived"
                                  ? "Archived"
                                  : "Draft"
                            }
                          />
                          {item.externalRegistrationNumber && (
                            <span className="text-xs text-slate-500">
                              PEMA Reg: {item.externalRegistrationNumber}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-slate-500">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="size-3.5 text-slate-500" />
                            <span>Created: {formatDate(item.createdAt)}</span>
                          </span>
                          <span className="text-slate-300 hidden sm:inline">|</span>
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="size-3.5 text-slate-500" />
                            <span>Last updated: {formatDate(item.updatedAt)}</span>
                          </span>
                          {ownership === "all" && (
                            <>
                              <span className="text-slate-300 hidden sm:inline">|</span>
                              <span className="inline-flex items-center gap-1.5 text-slate-600">
                                <UserIcon className="size-3.5 text-slate-500" />
                                <span>
                                  Created by:{" "}
                                  <strong className="font-medium text-[#0f2942]">
                                    {item.createdByName || "Unknown"}
                                  </strong>
                                </span>
                              </span>
                            </>
                          )}
                          <span className="text-slate-300 hidden sm:inline">|</span>
                          <span className="inline-flex items-center gap-1.5 text-[#0d737f] font-semibold">
                            <Layers className="size-3.5 text-[#0f2942]/80" />
                            <span>
                              {item.completedFormsCount} / 7 forms completed
                              {item.draftFormsCount > 0
                                ? ` · ${item.draftFormsCount} draft`
                                : ""}
                              {item.totalSubmissionsCount > 0
                                ? ` · ${item.totalSubmissionsCount} saved submission${
                                    item.totalSubmissionsCount > 1 ? "s" : ""
                                  }`
                                : ""}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 pl-0 sm:pl-2">
                      <span className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-[12.5px] font-medium text-[#0f2942] group-hover:bg-[#0d737f] group-hover:text-white group-hover:border-[#0d737f] transition-colors">
                        <span>Open Record</span>
                        <ArrowRight className="size-3.5" />
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      <PaginationControls
        page={data.page}
        totalPages={data.totalPages}
        total={data.total}
        limit={data.limit}
        itemLabel="records"
        onPageChange={(nextPage) => setPage(nextPage)}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit);
          setPage(1);
        }}
      />
    </div>
  );
}
