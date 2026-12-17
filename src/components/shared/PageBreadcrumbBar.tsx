"use client";

import { Fragment } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface BreadcrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
}

interface PageBreadcrumbBarProps {
  items: BreadcrumbItem[];
  backHref?: string;
  onBack?: () => void;
  backLabel?: string;
}

export function PageBreadcrumbBar({
  items,
  backHref,
  onBack,
  backLabel = "Back",
}: PageBreadcrumbBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {onBack ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onBack}
          className="h-8 px-3 rounded-lg bg-white border-slate-200 text-[#0f2942] shadow-2xs hover:bg-slate-50 shrink-0"
        >
          <ArrowLeft className="size-3.5" />
          <span>{backLabel}</span>
        </Button>
      ) : backHref ? (
        <Link href={backHref} className="shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 px-3 rounded-lg bg-white border-slate-200 text-[#0f2942] shadow-2xs hover:bg-slate-50"
          >
            <ArrowLeft className="size-3.5" />
            <span>{backLabel}</span>
          </Button>
        </Link>
      ) : null}

      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 min-w-0"
      >
        <Home className="size-3.5 text-slate-400 shrink-0" />
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <Fragment key={`${item.label}-${idx}`}>
              <ChevronRight className="size-3 text-slate-400 shrink-0" />
              {item.onClick && !isLast ? (
                <button
                  type="button"
                  onClick={item.onClick}
                  className="hover:text-[#0f2942] underline-offset-2 hover:underline transition-colors"
                >
                  {item.label}
                </button>
              ) : item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="hover:text-[#0f2942] underline-offset-2 hover:underline transition-colors"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  className={
                    isLast
                      ? "font-semibold text-[#0f2942] truncate max-w-xs sm:max-w-md"
                      : "text-slate-600"
                  }
                >
                  {item.label}
                </span>
              )}
            </Fragment>
          );
        })}
      </nav>
    </div>
  );
}
