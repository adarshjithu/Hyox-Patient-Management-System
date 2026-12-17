import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type StatusVariant =
  | "not_started"
  | "draft"
  | "completed"
  | "registered"
  | "archived"
  | "optional"
  | "warning";

const VARIANT_CLASSES: Record<StatusVariant, string> = {
  not_started: "border-transparent bg-slate-100 text-slate-600 font-medium",
  draft: "border-transparent bg-[#fef0c7] text-[#92400e] font-semibold",
  completed: "border-transparent bg-[#d9f3ef] text-[#0d6e63] font-semibold",
  registered: "border-transparent bg-[#e1effb] text-[#0c4a6e] font-semibold",
  archived: "border-transparent bg-slate-100 text-slate-500 font-medium",
  optional: "border-slate-200 bg-white text-slate-500 font-medium",
  warning: "border-rose-200/80 bg-rose-50 text-rose-700 font-semibold",
};

const DOT_CLASSES: Record<StatusVariant, string> = {
  not_started: "bg-slate-400",
  draft: "bg-[#d97706]",
  completed: "bg-[#0d9488]",
  registered: "bg-[#0284c7]",
  archived: "bg-slate-400",
  optional: "bg-slate-300",
  warning: "bg-rose-500",
};

export function StatusBadge({
  variant,
  label,
  className,
}: {
  variant: StatusVariant;
  label: string;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "inline-flex items-center gap-1.5 font-medium text-xs px-2.5 py-0.5 rounded-full border",
        VARIANT_CLASSES[variant],
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", DOT_CLASSES[variant])} />
      <span>{label}</span>
    </Badge>
  );
}
