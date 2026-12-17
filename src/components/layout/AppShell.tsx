"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  FolderOpen,
  KeyRound,
  LogOut,
  Menu,
  ShieldAlert,
  User,
  UserCog,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types";

interface ShellUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  mustResetPassword?: boolean;
}

const BASE_NAV_ITEMS = [
  {
    label: "Records",
    href: "/records",
    icon: FolderOpen,
    adminOnly: false,
  },
  {
    label: "Patients",
    href: "/patients",
    icon: Users,
    adminOnly: false,
  },
  {
    label: "Admin Users",
    href: "/admin-users",
    icon: UserCog,
    adminOnly: true,
  },
  {
    label: "Security",
    href: "/security",
    icon: KeyRound,
    adminOnly: false,
  },
] as const;

function BrandLogo() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0d6e7a] text-white font-bold text-xs tracking-wider shadow-xs">
        HP
      </div>
      <div className="min-w-0 leading-tight">
        <p className="text-sm font-bold tracking-tight text-[#0f2942]">
          HYOX PEMA
        </p>
        <p className="text-[11px] font-medium text-slate-500 truncate">
          Patient Record System
        </p>
      </div>
    </div>
  );
}

function SidebarNav({
  role,
  onNavigate,
}: {
  role: UserRole;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const visibleItems = BASE_NAV_ITEMS.filter(
    (item) => !item.adminOnly || role === "admin"
  );

  return (
    <nav className="flex-1 px-3 py-5 space-y-1.5" aria-label="Primary Navigation">
      {visibleItems.map((item) => {
        const Icon = item.icon;
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "group flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all duration-150",
              active
                ? "bg-gradient-to-r from-[#0d737f] to-[#118997] text-white shadow-sm"
                : "text-slate-200/90 hover:bg-white/10 hover:text-white"
            )}
          >
            <Icon
              className={cn(
                "size-4 shrink-0 transition-colors",
                active
                  ? "text-white"
                  : "text-slate-300/80 group-hover:text-white"
              )}
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarFooter({
  onLogout,
  signingOut,
}: {
  onLogout: () => void;
  signingOut: boolean;
}) {
  return (
    <div className="relative overflow-hidden px-3 py-3 border-t border-white/10">
      <div className="pointer-events-none absolute -bottom-8 -left-6 h-24 w-44 rounded-full bg-[#0d737f]/25 blur-xl" />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onLogout}
        disabled={signingOut}
        className="relative w-full justify-start gap-3 rounded-lg px-3.5 py-2.5 h-auto text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white"
      >
        <LogOut className="size-4 shrink-0 text-slate-300" />
        <span>{signingOut ? "Signing out..." : "Logout"}</span>
      </Button>
    </div>
  );
}

export function AppShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    await signOut({ callbackUrl: "/login" });
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f8fb]">
      {/* Full-Width Top White Header */}
      <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center h-full">
          {/* Mobile menu trigger */}
          <div className="flex items-center gap-2.5 pl-4 md:hidden">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label="Open navigation menu"
                  />
                }
              >
                <Menu className="size-4" />
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-64 p-0 flex flex-col bg-gradient-to-b from-[#0b253c] via-[#0e2d47] to-[#081d2f] text-white border-r-0"
              >
                <SheetHeader className="px-4 py-4 border-b border-white/10 bg-white">
                  <SheetTitle className="sr-only">Navigation</SheetTitle>
                  <BrandLogo />
                </SheetHeader>
                <SidebarNav
                  role={user.role}
                  onNavigate={() => setMobileOpen(false)}
                />
                <SidebarFooter onLogout={handleLogout} signingOut={signingOut} />
              </SheetContent>
            </Sheet>
            <BrandLogo />
          </div>

          {/* Desktop Brand aligned with Sidebar */}
          <div className="hidden md:flex md:w-60 h-full items-center px-4 border-r border-slate-200">
            <BrandLogo />
          </div>

          {/* Subtle Clinic Subtitle */}
          <div className="hidden sm:flex items-center px-6 text-[13px] font-medium text-[#0f2942]/80">
            PEMA Wellness – HBOT Clinical Documentation
          </div>
        </div>

        <div className="px-4 sm:px-6 flex items-center">
          <Popover>
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label="Open profile details"
                  className="size-9 rounded-full border-slate-200 bg-[#e3f4f2]/70 text-[#0d737f] hover:bg-[#e3f4f2] hover:text-[#0f2942]"
                />
              }
            >
              <User className="size-4" />
            </PopoverTrigger>
            <PopoverContent align="end" sideOffset={8} className="w-64 p-0 overflow-hidden">
              <div className="p-3.5 bg-slate-50/70 border-b border-slate-100 flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#e3f4f2] text-[#0d737f]">
                  <User className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#0f2942] truncate">
                    {user.name || "User"}
                  </p>
                  <p className="text-xs text-slate-500 truncate">{user.email}</p>
                </div>
              </div>
              <div className="p-1.5 space-y-0.5">
                <Link
                  href="/security"
                  className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-[#0f2942] hover:bg-slate-100 transition-colors"
                >
                  <KeyRound className="size-3.5 text-[#0d737f]" />
                  <span>Security &amp; Password</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={signingOut}
                  className="w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors disabled:opacity-50"
                >
                  <LogOut className="size-3.5" />
                  <span>{signingOut ? "Signing out..." : "Logout"}</span>
                </button>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Desktop Dark Navy Sidebar */}
        <aside className="hidden md:flex md:w-60 md:flex-col md:fixed md:top-16 md:bottom-0 bg-gradient-to-b from-[#0b253c] via-[#0e2d47] to-[#081d2f] text-white z-20">
          <SidebarNav role={user.role} />
          <SidebarFooter onLogout={handleLogout} signingOut={signingOut} />
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 md:pl-60 min-w-0">
          <div className="p-4 sm:p-6 lg:px-8 lg:py-6 max-w-7xl w-full mx-auto space-y-4">
            {user.mustResetPassword && pathname !== "/security" && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="size-4 text-amber-700 shrink-0" />
                  <span>
                    You are signed in with a temporary password. Please set a new
                    personal password for your account.
                  </span>
                </div>
                <Link href="/security" className="shrink-0">
                  <Button
                    size="xs"
                    variant="outline"
                    className="border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
                  >
                    Change Password
                  </Button>
                </Link>
              </div>
            )}
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
