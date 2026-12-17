"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Ban,
  Check,
  Copy,
  Edit3,
  Eye,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCog,
} from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { PaginationControls } from "@/components/shared/PaginationControls";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PageBreadcrumbBar } from "@/components/shared/PageBreadcrumbBar";
import { apiClient, extractApiError } from "@/lib/api-client";
import { formatDate } from "@/lib/utils";
import type { AdminUserItem } from "@/services/user.service";
import type { UserRole } from "@/types";

interface UsersResponse {
  items: AdminUserItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const ROLE_LABELS: Record<string, string> = {
  all: "All Roles",
  admin: "Admin",
  sub_admin: "Sub Admin",
};

const STATUS_LABELS: Record<string, string> = {
  all: "All Statuses",
  active: "Active",
  blocked: "Blocked",
};

function generateClientPassword(length = 12): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%&*";
  const all = upper + lower + digits + symbols;

  const pick = (pool: string) => {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return pool[buf[0] % pool.length];
  };

  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  for (let i = chars.length; i < length; i++) {
    chars.push(pick(all));
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    const j = buf[0] % (i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }
  return chars.join("");
}

export function AdminUsersClient({
  currentUserId,
  initialData,
}: {
  currentUserId: string;
  initialData: UsersResponse;
}) {
  const [fetchedData, setFetchedData] = useState<UsersResponse | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const prevQueryRef = useRef({
    search: "",
    roleFilter: "all",
    statusFilter: "all",
    page: 1,
    limit: 10,
  });

  // Create Dialog state
  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createEmail, setCreateEmail] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [creating, setCreating] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{
    name: string;
    email: string;
    role: UserRole;
    password: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // View Dialog state
  const [viewOpen, setViewOpen] = useState(false);
  const [viewLoading, setViewLoading] = useState(false);
  const [viewUser, setViewUser] = useState<AdminUserItem | null>(null);
  const [viewStats, setViewStats] = useState<{
    recordsCreated: number;
    formsCreated: number;
  } | null>(null);

  // Edit Dialog state
  const [editUser, setEditUser] = useState<AdminUserItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editRegeneratePassword, setEditRegeneratePassword] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [resetPasswordResult, setResetPasswordResult] = useState<{
    email: string;
    password: string;
  } | null>(null);

  // Block / Delete AlertDialogs
  const [blockTarget, setBlockTarget] = useState<AdminUserItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminUserItem | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const data = fetchedData ?? initialData;

  const fetchUsers = useCallback(
    async (
      nextSearch: string,
      nextRole: string,
      nextStatus: string,
      nextPage: number,
      nextLimit: number
    ) => {
      setLoading(true);
      setError(null);
      try {
        const { data: json } = await apiClient.get<UsersResponse>("/api/users", {
          params: {
            search: nextSearch,
            role: nextRole,
            status: nextStatus,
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
            "Unable to load admin users. Please try again."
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
      prev.roleFilter === roleFilter &&
      prev.statusFilter === statusFilter &&
      prev.page === page &&
      prev.limit === limit
    ) {
      return;
    }
    prevQueryRef.current = { search, roleFilter, statusFilter, page, limit };
    const timer = setTimeout(() => {
      void fetchUsers(search, roleFilter, statusFilter, page, limit);
    }, 220);
    return () => clearTimeout(timer);
  }, [search, roleFilter, statusFilter, page, limit, fetchUsers]);

  function copyText(value: string, key: string) {
    void navigator.clipboard.writeText(value);
    setCopiedKey(key);
    toast.success("Copied to clipboard");
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1800);
  }

  function openCreateDialog() {
    setCreateName("");
    setCreateEmail("");
    setCreatePassword(generateClientPassword(12));
    setCreatedCredentials(null);
    setCreateOpen(true);
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    if (!createName.trim() || !createEmail.trim()) {
      toast.error("Name and email are required.");
      return;
    }

    setCreating(true);
    try {
      const { data: res } = await apiClient.post<{
        user: AdminUserItem;
        generatedPassword: string;
      }>("/api/users", {
        name: createName.trim(),
        email: createEmail.trim(),
        role: "sub_admin",
        password: createPassword,
      });

      toast.success("Sub-admin user created.");
      setCreatedCredentials({
        name: res.user.name,
        email: res.user.email,
        role: res.user.role,
        password: res.generatedPassword,
      });
      await fetchUsers(search, roleFilter, statusFilter, 1, limit);
      setPage(1);
    } catch (err) {
      toast.error(extractApiError(err, "Unable to create user.").message);
    } finally {
      setCreating(false);
    }
  }

  async function openViewDialog(user: AdminUserItem) {
    setViewUser(user);
    setViewStats(null);
    setViewOpen(true);
    setViewLoading(true);
    try {
      const { data: res } = await apiClient.get<{
        user: AdminUserItem;
        stats: { recordsCreated: number; formsCreated: number };
      }>(`/api/users/${user._id}`, {
        headers: { "Cache-Control": "no-store" },
      });
      setViewUser(res.user);
      setViewStats(res.stats);
    } catch (err) {
      toast.error(extractApiError(err, "Unable to load user details.").message);
    } finally {
      setViewLoading(false);
    }
  }

  function openEditDialog(user: AdminUserItem) {
    setEditUser(user);
    setEditName(user.name);
    setEditEmail(user.email);
    setEditRegeneratePassword(false);
    setResetPasswordResult(null);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editUser) return;

    setSavingEdit(true);
    try {
      const { data: res } = await apiClient.patch<{
        user: AdminUserItem;
        generatedPassword?: string;
      }>(`/api/users/${editUser._id}`, {
        name: editName.trim(),
        email: editEmail.trim(),
        regeneratePassword: editRegeneratePassword,
      });

      toast.success("User updated.");
      await fetchUsers(search, roleFilter, statusFilter, page, limit);

      if (res.generatedPassword) {
        setResetPasswordResult({
          email: res.user.email,
          password: res.generatedPassword,
        });
      } else {
        setEditUser(null);
      }
    } catch (err) {
      toast.error(extractApiError(err, "Unable to update user.").message);
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleToggleBlock() {
    if (!blockTarget) return;
    setActionLoading(true);
    try {
      const nextBlocked = !blockTarget.isBlocked;
      await apiClient.patch(`/api/users/${blockTarget._id}`, {
        isBlocked: nextBlocked,
      });
      toast.success(
        nextBlocked
          ? `${blockTarget.name} has been blocked.`
          : `${blockTarget.name} has been unblocked.`
      );
      setBlockTarget(null);
      await fetchUsers(search, roleFilter, statusFilter, page, limit);
    } catch (err) {
      toast.error(
        extractApiError(err, "Unable to update user block status.").message
      );
    } finally {
      setActionLoading(false);
    }
  }

  async function handleSoftDelete() {
    if (!deleteTarget) return;
    setActionLoading(true);
    try {
      await apiClient.delete(`/api/users/${deleteTarget._id}`);
      toast.success(`${deleteTarget.name} has been deleted.`);
      setDeleteTarget(null);
      await fetchUsers(search, roleFilter, statusFilter, page, limit);
    } catch (err) {
      toast.error(extractApiError(err, "Unable to delete user.").message);
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageBreadcrumbBar items={[{ label: "Admin Users" }]} />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#e3f4f2] text-[#0d737f]">
            <UserCog className="size-5" />
          </div>
          <div>
            <h1 className="text-[26px] leading-tight font-bold tracking-tight text-[#0f2942]">
              Admin Users
            </h1>
            <p className="text-[13px] text-slate-500 mt-0.5">
              Create and manage admin and sub-admin accounts with autogenerated
              credentials
            </p>
          </div>
        </div>
        <Button onClick={openCreateDialog} size="sm" className="h-9 px-4">
          <Plus className="size-4" />
          <span>Create Admin User</span>
        </Button>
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
            placeholder="Search by name or email..."
            className="pl-10 h-10 text-[13px] bg-white border-slate-200 rounded-lg shadow-2xs"
          />
        </div>
        <Select
          value={roleFilter}
          onValueChange={(v) => {
            setRoleFilter(v || "all");
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-44 h-10 text-[13px] font-medium text-[#0f2942] bg-white border-slate-200 rounded-lg shadow-2xs">
            <SelectValue>{ROLE_LABELS[roleFilter] || "All Roles"}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
            <SelectItem value="sub_admin">Sub Admin</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={statusFilter}
          onValueChange={(v) => {
            setStatusFilter(v || "all");
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-44 h-10 text-[13px] font-medium text-[#0f2942] bg-white border-slate-200 rounded-lg shadow-2xs">
            <SelectValue>
              {STATUS_LABELS[statusFilter] || "All Statuses"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="blocked">Blocked</SelectItem>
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
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} className="h-9 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : data.items.length === 0 ? (
        <Card className="border-slate-200 border-dashed bg-white">
          <CardContent className="py-12 px-4 flex flex-col items-center justify-center text-center space-y-3">
            <div className="h-11 w-11 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
              <UserCog className="size-5" />
            </div>
            <p className="text-sm font-medium text-slate-700">
              No users found matching the current filter.
            </p>
            <Button size="sm" onClick={openCreateDialog}>
              <Plus className="size-4" />
              <span>Create Admin User</span>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="py-0 border-slate-200/90 bg-white overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/90 border-b border-slate-200">
                  <TableHead className="text-xs font-semibold text-[#0f2942]">
                    Name
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-[#0f2942]">
                    Email
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-[#0f2942]">
                    Role
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-[#0f2942]">
                    Status
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-[#0f2942]">
                    Last Login
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-[#0f2942]">
                    Created
                  </TableHead>
                  <TableHead className="text-right text-xs font-semibold text-[#0f2942]">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((u) => {
                  const isSelf = u._id === currentUserId;
                  return (
                    <TableRow key={u._id} className="hover:bg-slate-50/80">
                      <TableCell className="font-semibold text-[13.5px] text-[#0f2942]">
                        <div className="flex items-center gap-2">
                          <span>{u.name}</span>
                          {isSelf && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                              You
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-slate-600">
                        {u.email}
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          variant={u.role === "admin" ? "registered" : "draft"}
                          label={u.role === "admin" ? "Admin" : "Sub Admin"}
                        />
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          variant={u.isBlocked ? "warning" : "completed"}
                          label={u.isBlocked ? "Blocked" : "Active"}
                        />
                      </TableCell>
                      <TableCell className="text-xs text-slate-600">
                        {u.lastLoginAt ? formatDate(u.lastLoginAt) : "Never"}
                      </TableCell>
                      <TableCell className="text-xs text-slate-600">
                        {formatDate(u.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => void openViewDialog(u)}
                          >
                            <Eye className="size-3" />
                            <span>View</span>
                          </Button>
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => openEditDialog(u)}
                          >
                            <Edit3 className="size-3" />
                            <span>Edit</span>
                          </Button>
                          {!isSelf && (
                            <>
                              <Button
                                variant="outline"
                                size="xs"
                                onClick={() => setBlockTarget(u)}
                                className={
                                  u.isBlocked
                                    ? "text-teal-700 border-teal-200 hover:bg-teal-50"
                                    : "text-amber-700 border-amber-200 hover:bg-amber-50"
                                }
                              >
                                <Ban className="size-3" />
                                <span>{u.isBlocked ? "Unblock" : "Block"}</span>
                              </Button>
                              <Button
                                variant="outline"
                                size="xs"
                                onClick={() => setDeleteTarget(u)}
                                className="text-red-700 border-red-200 hover:bg-red-50"
                              >
                                <Trash2 className="size-3" />
                                <span>Delete</span>
                              </Button>
                            </>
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
        itemLabel="users"
        onPageChange={(nextPage) => setPage(nextPage)}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit);
          setPage(1);
        }}
      />

      {/* Create Admin User Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {createdCredentials ? "Sub Admin Created" : "Create Sub Admin"}
            </DialogTitle>
            <DialogDescription>
              {createdCredentials
                ? "Share these login credentials securely. The user can change their password under Security after signing in."
                : "Enter sub-admin details. A strong password is autogenerated automatically."}
            </DialogDescription>
          </DialogHeader>

          {createdCredentials ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-teal-200 bg-teal-50/70 p-4 space-y-2.5 text-xs">
                <div className="flex items-center gap-2 font-semibold text-teal-900">
                  <ShieldCheck className="size-4 text-teal-700" />
                  <span>Account Ready</span>
                </div>
                <div className="space-y-1.5 text-slate-700">
                  <p>
                    <span className="font-medium text-slate-500">Name:</span>{" "}
                    <strong className="text-[#0f2942]">
                      {createdCredentials.name}
                    </strong>
                  </p>
                  <p>
                    <span className="font-medium text-slate-500">Email:</span>{" "}
                    <strong className="text-[#0f2942]">
                      {createdCredentials.email}
                    </strong>
                  </p>
                  <p>
                    <span className="font-medium text-slate-500">Role:</span>{" "}
                    <strong className="text-[#0f2942]">
                      {createdCredentials.role === "admin"
                        ? "Admin"
                        : "Sub Admin"}
                    </strong>
                  </p>
                </div>
                <div className="pt-1">
                  <Label className="text-[11px] text-slate-600">
                    Autogenerated Temporary Password
                  </Label>
                  <div className="mt-1 flex items-center gap-2">
                    <Input
                      readOnly
                      value={createdCredentials.password}
                      className="font-mono text-xs bg-white"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        copyText(createdCredentials.password, "created-pw")
                      }
                    >
                      {copiedKey === "created-pw" ? (
                        <Check className="size-3.5 text-teal-700" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                      <span>Copy</span>
                    </Button>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" onClick={() => setCreateOpen(false)}>
                  Done
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={handleCreateUser} className="space-y-3.5">
              <div className="space-y-1">
                <Label htmlFor="create-name">
                  Name <span className="text-red-600">*</span>
                </Label>
                <Input
                  id="create-name"
                  required
                  minLength={2}
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="Full name"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="create-email">
                  Email <span className="text-red-600">*</span>
                </Label>
                <Input
                  id="create-email"
                  type="email"
                  required
                  value={createEmail}
                  onChange={(e) => setCreateEmail(e.target.value)}
                  placeholder="user@example.com"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="create-password">
                  Password (Autogenerated)
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="create-password"
                    readOnly
                    value={createPassword}
                    className="font-mono text-xs bg-slate-50"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    title="Regenerate password"
                    onClick={() => setCreatePassword(generateClientPassword(12))}
                  >
                    <RefreshCw className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    title="Copy password"
                    onClick={() => copyText(createPassword, "draft-pw")}
                  >
                    {copiedKey === "draft-pw" ? (
                      <Check className="size-3.5 text-teal-700" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                  </Button>
                </div>
                <p className="text-[11px] text-slate-500">
                  Autogenerated password. The user can reset it from the
                  Security sidebar after login.
                </p>
              </div>

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCreateOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={creating}>
                  {creating && <Loader2 className="size-4 animate-spin" />}
                  <span>{creating ? "Creating..." : "Create User"}</span>
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* View User Dialog */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>User Details</DialogTitle>
            <DialogDescription>
              Account information and activity summary.
            </DialogDescription>
          </DialogHeader>
          {viewUser && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-md border border-slate-200 bg-slate-50/70 p-2.5">
                  <p className="text-[11px] uppercase text-slate-500">Name</p>
                  <p className="font-semibold text-[#0f2942]">{viewUser.name}</p>
                </div>
                <div className="rounded-md border border-slate-200 bg-slate-50/70 p-2.5">
                  <p className="text-[11px] uppercase text-slate-500">Role</p>
                  <p className="font-semibold text-[#0f2942]">
                    {viewUser.role === "admin" ? "Admin" : "Sub Admin"}
                  </p>
                </div>
                <div className="col-span-2 rounded-md border border-slate-200 bg-slate-50/70 p-2.5">
                  <p className="text-[11px] uppercase text-slate-500">Email</p>
                  <p className="font-medium text-slate-800">{viewUser.email}</p>
                </div>
                <div className="rounded-md border border-slate-200 bg-slate-50/70 p-2.5">
                  <p className="text-[11px] uppercase text-slate-500">Status</p>
                  <p className="font-medium text-slate-800">
                    {viewUser.isBlocked ? "Blocked" : "Active"}
                  </p>
                </div>
                <div className="rounded-md border border-slate-200 bg-slate-50/70 p-2.5">
                  <p className="text-[11px] uppercase text-slate-500">
                    Password State
                  </p>
                  <p className="font-medium text-slate-800">
                    {viewUser.mustResetPassword ? "Temporary" : "User Set"}
                  </p>
                </div>
                <div className="rounded-md border border-slate-200 bg-slate-50/70 p-2.5">
                  <p className="text-[11px] uppercase text-slate-500">
                    Last Login
                  </p>
                  <p className="text-xs font-medium text-slate-800">
                    {viewUser.lastLoginAt
                      ? formatDate(viewUser.lastLoginAt)
                      : "Never"}
                  </p>
                </div>
                <div className="rounded-md border border-slate-200 bg-slate-50/70 p-2.5">
                  <p className="text-[11px] uppercase text-slate-500">
                    Created
                  </p>
                  <p className="text-xs font-medium text-slate-800">
                    {formatDate(viewUser.createdAt)}
                  </p>
                </div>
              </div>

              <div className="rounded-md border border-slate-200 p-3 flex items-center justify-between text-xs">
                {viewLoading ? (
                  <span className="text-slate-500">Loading activity...</span>
                ) : (
                  <>
                    <span className="text-slate-600">
                      Records Created:{" "}
                      <strong className="text-[#0f2942]">
                        {viewStats?.recordsCreated ?? 0}
                      </strong>
                    </span>
                    <span className="text-slate-600">
                      Forms Created:{" "}
                      <strong className="text-[#0f2942]">
                        {viewStats?.formsCreated ?? 0}
                      </strong>
                    </span>
                  </>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog
        open={editUser !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditUser(null);
            setResetPasswordResult(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {resetPasswordResult ? "User Updated" : "Edit Admin User"}
            </DialogTitle>
            <DialogDescription>
              {resetPasswordResult
                ? "A new temporary password has been generated for this account."
                : "Update user profile details, role, or generate a new temporary password."}
            </DialogDescription>
          </DialogHeader>

          {resetPasswordResult ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-teal-200 bg-teal-50/70 p-4 space-y-2 text-xs">
                <p className="text-slate-700">
                  Account:{" "}
                  <strong className="text-[#0f2942]">
                    {resetPasswordResult.email}
                  </strong>
                </p>
                <Label className="text-[11px] text-slate-600">
                  New Autogenerated Password
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={resetPasswordResult.password}
                    className="font-mono text-xs bg-white"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      copyText(resetPasswordResult.password, "reset-pw")
                    }
                  >
                    {copiedKey === "reset-pw" ? (
                      <Check className="size-3.5 text-teal-700" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                    <span>Copy</span>
                  </Button>
                </div>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  onClick={() => {
                    setEditUser(null);
                    setResetPasswordResult(null);
                  }}
                >
                  Done
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div className="space-y-1">
                <Label htmlFor="edit-name">Name</Label>
                <Input
                  id="edit-name"
                  required
                  minLength={2}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="edit-email">Email</Label>
                <Input
                  id="edit-email"
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                />
              </div>

              <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3 flex items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-[#0f2942] flex items-center gap-1.5">
                    <KeyRound className="size-3.5 text-[#0e6f85]" />
                    <span>Regenerate Temporary Password</span>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Generates a new autogenerated password on save.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={editRegeneratePassword}
                  onChange={(e) => setEditRegeneratePassword(e.target.checked)}
                  className="h-4 w-4 accent-[#0d737f]"
                />
              </div>

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditUser(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={savingEdit}>
                  {savingEdit && <Loader2 className="size-4 animate-spin" />}
                  <span>{savingEdit ? "Saving..." : "Save Changes"}</span>
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Block / Unblock Confirmation */}
      <AlertDialog
        open={blockTarget !== null}
        onOpenChange={(open) => {
          if (!open) setBlockTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {blockTarget?.isBlocked ? "Unblock User" : "Block User"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {blockTarget?.isBlocked
                ? `Allow ${blockTarget?.name} (${blockTarget?.email}) to sign in and access clinical records again?`
                : `Block ${blockTarget?.name} (${blockTarget?.email})? They will immediately lose access and be unable to sign in until unblocked.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={actionLoading}
              variant={blockTarget?.isBlocked ? "default" : "destructive"}
              onClick={() => void handleToggleBlock()}
            >
              {actionLoading
                ? "Updating..."
                : blockTarget?.isBlocked
                  ? "Unblock User"
                  : "Block User"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Soft Delete Confirmation */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete User</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {deleteTarget?.name} (
              {deleteTarget?.email})? This performs a soft delete: their access
              is permanently revoked while preserving clinical records and audit
              history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={actionLoading}
              variant="destructive"
              onClick={() => void handleSoftDelete()}
            >
              {actionLoading ? "Deleting..." : "Delete User"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
