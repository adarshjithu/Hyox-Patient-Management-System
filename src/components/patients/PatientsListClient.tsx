"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpDown,
  Edit3,
  Eye,
  Search,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PageBreadcrumbBar } from "@/components/shared/PageBreadcrumbBar";
import { AddRecordButton } from "@/components/records/AddRecordButton";
import { PatientsExportActions } from "@/components/patients/PatientsExportActions";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { apiClient, extractApiError } from "@/lib/api-client";
import { formatDate } from "@/lib/utils";

interface PatientListItem {
  _id: string;
  patientId: string;
  externalRegistrationNumber: string;
  fullName: string;
  age: number | null;
  sex: string;
  contactNumber: string;
  email: string;
  status: "draft" | "registered" | "archived";
  createdByName?: string | null;
  canEdit?: boolean;
  totalSavedForms: number;
  updatedAt: string;
}

interface PatientsResponse {
  items: PatientListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const PATIENT_STATUS_LABELS: Record<string, string> = {
  registered: "Registered",
  all: "All Statuses",
  draft: "Draft",
  archived: "Archived",
};

const PATIENT_OWNERSHIP_LABELS: Record<"all" | "mine", string> = {
  all: "All Records",
  mine: "My Own Records",
};

export function PatientsListClient({
  initialData,
}: {
  initialData: PatientsResponse;
}) {
  const router = useRouter();
  const [fetchedData, setFetchedData] = useState<PatientsResponse | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("registered");
  const [ownership, setOwnership] = useState<"all" | "mine">("all");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const prevQueryRef = useRef({
    search: "",
    status: "registered",
    ownership: "all" as "all" | "mine",
    sortBy: "createdAt",
    sortDir: "desc" as "asc" | "desc",
    page: 1,
    limit: 10,
  });

  const data = fetchedData ?? initialData;

  const fetchPatients = useCallback(
    async (
      nextSearch: string,
      nextStatus: string,
      nextOwnership: "all" | "mine",
      nextSortBy: string,
      nextSortDir: "asc" | "desc",
      nextPage: number,
      nextLimit: number
    ) => {
      setLoading(true);
      setError(null);
      try {
        const { data: json } = await apiClient.get<PatientsResponse>(
          "/api/patients",
          {
            params: {
              search: nextSearch,
              status: nextStatus,
              ownership: nextOwnership,
              sortBy: nextSortBy,
              sortDir: nextSortDir,
              page: nextPage,
              limit: nextLimit,
            },
            headers: { "Cache-Control": "no-store" },
          }
        );
        setFetchedData(json);
      } catch (err) {
        setError(
          extractApiError(
            err,
            "Unable to load patients. Check your connection."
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
      prev.sortBy === sortBy &&
      prev.sortDir === sortDir &&
      prev.page === page &&
      prev.limit === limit
    ) {
      return;
    }
    prevQueryRef.current = {
      search,
      status,
      ownership,
      sortBy,
      sortDir,
      page,
      limit,
    };
    const timer = setTimeout(() => {
      fetchPatients(search, status, ownership, sortBy, sortDir, page, limit);
    }, 220);
    return () => clearTimeout(timer);
  }, [search, status, ownership, sortBy, sortDir, page, limit, fetchPatients]);

  function toggleSort(field: string) {
    if (sortBy === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir("asc");
    }
    setPage(1);
  }

  return (
    <div className="space-y-4">
      <PageBreadcrumbBar items={[{ label: "Patients" }]} />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#e3f4f2] text-[#0d737f]">
            <Users className="size-5" />
          </div>
          <div>
            <h1 className="text-[26px] leading-tight font-bold tracking-tight text-[#0f2942]">
              Patients
            </h1>
            <p className="text-[13px] text-slate-500 mt-0.5">
              Registered patient profiles and saved HBOT clinical documentation
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <PatientsExportActions
            search={search}
            status={status}
            ownership={ownership}
          />
          <AddRecordButton />
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="size-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by patient ID, patient name, contact number, or email..."
            className="pl-10 h-10 text-[13px] bg-white border-slate-200 rounded-lg shadow-2xs"
          />
        </div>
        <Select
          value={status}
          onValueChange={(v) => {
            setStatus(v || "registered");
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-48 h-10 text-[13px] font-medium text-[#0f2942] bg-white border-slate-200 rounded-lg shadow-2xs">
            <SelectValue>{PATIENT_STATUS_LABELS[status] || "Registered"}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="registered">Registered</SelectItem>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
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
            <SelectValue>{PATIENT_OWNERSHIP_LABELS[ownership]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Records</SelectItem>
            <SelectItem value="mine">My Own Records</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4 space-y-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-9 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : data.items.length === 0 ? (
        <Card className="border-slate-200 border-dashed bg-white">
          <CardContent className="py-12 px-4 flex flex-col items-center justify-center text-center space-y-3">
            <div className="h-11 w-11 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
              <Users className="size-5" />
            </div>
            <p className="text-sm font-medium text-slate-700">
              No patients found matching the current filter.
            </p>
            <p className="text-xs text-slate-500 max-w-md">
              Patients appear automatically once their identification details are
              saved in the Initial Medical Assessment form.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="py-0 border-slate-200/90 bg-white overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/90 border-b border-slate-200">
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => toggleSort("patientId")}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f2942] hover:text-[#0e6f85]"
                    >
                      <span>Patient ID</span>
                      <ArrowUpDown className="size-3" />
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => toggleSort("fullName")}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f2942] hover:text-[#0e6f85]"
                    >
                      <span>Patient</span>
                      <ArrowUpDown className="size-3" />
                    </button>
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-[#0f2942]">
                    Contact
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-[#0f2942]">
                    Forms
                  </TableHead>
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => toggleSort("updatedAt")}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f2942] hover:text-[#0e6f85]"
                    >
                      <span>Updated</span>
                      <ArrowUpDown className="size-3" />
                    </button>
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-[#0f2942]">
                    Status
                  </TableHead>
                  {ownership === "all" && (
                    <TableHead className="text-xs font-semibold text-[#0f2942]">
                      Created By
                    </TableHead>
                  )}
                  <TableHead className="text-right text-xs font-semibold text-[#0f2942]">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((patient) => {
                  const viewHref = `/patients/${encodeURIComponent(
                    patient.patientId
                  )}`;
                  const editHref = `/patients/${encodeURIComponent(
                    patient.patientId
                  )}/edit`;
                  const demographics = [
                    patient.age !== null ? `${patient.age} yrs` : null,
                    patient.sex || null,
                  ]
                    .filter(Boolean)
                    .join(" · ");

                  return (
                    <TableRow
                      key={patient._id}
                      onClick={() => router.push(viewHref)}
                      className="cursor-pointer hover:bg-slate-50/90 transition-colors group"
                    >
                      <TableCell className="text-[12.5px] font-semibold text-[#0f2942] whitespace-nowrap py-3">
                        <Link
                          href={viewHref}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-block px-2.5 py-1 rounded-md bg-[#e5f1fb] text-[#0f2942] group-hover:bg-[#d6e9fa] transition-colors"
                        >
                          {patient.patientId}
                        </Link>
                      </TableCell>
                      <TableCell className="py-3">
                        <Link
                          href={viewHref}
                          onClick={(e) => e.stopPropagation()}
                          className="block space-y-0.5"
                        >
                          <p className="font-semibold text-[13.5px] text-[#0f2942] group-hover:text-[#0d737f] transition-colors">
                            {patient.fullName || "Unnamed Patient – Draft"}
                          </p>
                          <p className="text-[11.5px] text-slate-500">
                            {demographics || "—"}
                          </p>
                        </Link>
                      </TableCell>
                      <TableCell className="py-3 max-w-[210px]">
                        <div className="space-y-0.5 text-xs text-slate-600">
                          <p className="truncate">
                            {patient.contactNumber || "—"}
                          </p>
                          <p className="text-[11.5px] text-slate-500 truncate">
                            {patient.email || "—"}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="py-3 text-[12.5px] font-semibold text-[#0d737f] whitespace-nowrap">
                        {patient.totalSavedForms}
                      </TableCell>
                      <TableCell className="py-3 text-xs text-slate-600 whitespace-nowrap">
                        {formatDate(patient.updatedAt)}
                      </TableCell>
                      <TableCell className="py-3 whitespace-nowrap">
                        <StatusBadge
                          variant={patient.status}
                          label={
                            patient.status === "registered"
                              ? "Registered"
                              : patient.status === "archived"
                                ? "Archived"
                                : "Draft"
                          }
                        />
                      </TableCell>
                      {ownership === "all" && (
                        <TableCell className="py-3 text-xs text-slate-700 font-medium whitespace-nowrap">
                          {patient.createdByName || "—"}
                        </TableCell>
                      )}
                      <TableCell
                        className="py-3 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <Link href={viewHref}>
                            <Button variant="outline" size="xs">
                              <Eye className="size-3" />
                              <span>View</span>
                            </Button>
                          </Link>
                          {patient.canEdit && (
                            <Link href={editHref}>
                              <Button variant="outline" size="xs">
                                <Edit3 className="size-3" />
                                <span>Edit</span>
                              </Button>
                            </Link>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}

      <PaginationControls
        page={data.page}
        totalPages={data.totalPages}
        total={data.total}
        limit={data.limit}
        itemLabel="patients"
        onPageChange={(nextPage) => setPage(nextPage)}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit);
          setPage(1);
        }}
      />
    </div>
  );
}
