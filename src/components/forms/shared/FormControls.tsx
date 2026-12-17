"use client";

import { useFormContext } from "react-hook-form";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { SignaturePad } from "@/components/shared/SignaturePad";
import type { SignatureData } from "@/types";
import { cn } from "@/lib/utils";

function getErrorAtPath(
  errors: Record<string, unknown>,
  name: string
): string | undefined {
  const parts = name.split(".");
  let curr: unknown = errors;
  for (const part of parts) {
    if (curr && typeof curr === "object" && part in curr) {
      curr = (curr as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  if (
    curr &&
    typeof curr === "object" &&
    "message" in curr &&
    typeof (curr as { message?: unknown }).message === "string"
  ) {
    return (curr as { message: string }).message;
  }
  return undefined;
}

export function TextField({
  name,
  label,
  type = "text",
  placeholder,
  disabled,
  required,
  suffix,
  readOnly,
  className,
}: {
  name: string;
  label: string;
  type?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  suffix?: string;
  readOnly?: boolean;
  className?: string;
}) {
  const {
    register,
    formState: { errors },
  } = useFormContext();
  const error = getErrorAtPath(errors as Record<string, unknown>, name);

  return (
    <div className={cn("space-y-1", className)}>
      <Label htmlFor={name} className="text-xs font-medium text-slate-700">
        {label}
        {required && <span className="text-red-600 ml-0.5">*</span>}
      </Label>
      <div className="flex items-center gap-1.5">
        <Input
          id={name}
          type={type}
          disabled={disabled}
          readOnly={readOnly}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          className={cn(
            "h-8 text-sm bg-white disabled:bg-slate-50",
            readOnly && "bg-slate-50 font-medium text-[#0f2942]"
          )}
          {...register(name)}
        />
        {suffix && (
          <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
            {suffix}
          </span>
        )}
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function TextareaField({
  name,
  label,
  rows = 2,
  placeholder,
  disabled,
  required,
  className,
}: {
  name: string;
  label: string;
  rows?: number;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
}) {
  const {
    register,
    formState: { errors },
  } = useFormContext();
  const error = getErrorAtPath(errors as Record<string, unknown>, name);

  return (
    <div className={cn("space-y-1", className)}>
      <Label htmlFor={name} className="text-xs font-medium text-slate-700">
        {label}
        {required && <span className="text-red-600 ml-0.5">*</span>}
      </Label>
      <Textarea
        id={name}
        rows={rows}
        disabled={disabled}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        className="text-sm bg-white disabled:bg-slate-50"
        {...register(name)}
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function CheckboxField({
  name,
  label,
  disabled,
  className,
}: {
  name: string;
  label: string;
  disabled?: boolean;
  className?: string;
}) {
  const {
    watch,
    setValue,
    formState: { errors },
  } = useFormContext();
  const checked = Boolean(watch(name));
  const error = getErrorAtPath(errors as Record<string, unknown>, name);

  return (
    <div className={cn("space-y-1", className)}>
      <label
        className={cn(
          "flex items-start gap-2.5 text-sm text-slate-800 cursor-pointer select-none",
          disabled && "cursor-default opacity-90"
        )}
      >
        <Checkbox
          checked={checked}
          disabled={disabled}
          onCheckedChange={(val) =>
            setValue(name, Boolean(val), { shouldDirty: true })
          }
          className="mt-0.5"
        />
        <span className="leading-snug">{label}</span>
      </label>
      {error && <p className="text-xs text-red-600 pl-6">{error}</p>}
    </div>
  );
}

export function RadioOptionsField({
  name,
  label,
  options,
  disabled,
  required,
  layout = "row",
  className,
}: {
  name: string;
  label?: string;
  options: readonly string[];
  disabled?: boolean;
  required?: boolean;
  layout?: "row" | "column";
  className?: string;
}) {
  const {
    watch,
    setValue,
    formState: { errors },
  } = useFormContext();
  const value = (watch(name) as string) || "";
  const error = getErrorAtPath(errors as Record<string, unknown>, name);

  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <Label className="text-xs font-medium text-slate-700">
          {label}
          {required && <span className="text-red-600 ml-0.5">*</span>}
        </Label>
      )}
      <RadioGroup
        value={value}
        disabled={disabled}
        onValueChange={(val) =>
          setValue(name, String(val ?? ""), { shouldDirty: true })
        }
        className={cn(
          layout === "row"
            ? "flex flex-wrap items-center gap-4"
            : "grid grid-cols-1 gap-2"
        )}
      >
        {options.map((opt) => (
          <label
            key={opt}
            className={cn(
              "flex items-center gap-2 text-sm text-slate-800 cursor-pointer select-none",
              disabled && "cursor-default"
            )}
          >
            <RadioGroupItem value={opt} disabled={disabled} />
            <span>{opt}</span>
          </label>
        ))}
      </RadioGroup>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function SignatureField({
  name,
  label,
  disabled,
  defaultRole,
  required,
}: {
  name: string;
  label: string;
  disabled?: boolean;
  defaultRole?: string;
  required?: boolean;
}) {
  const {
    watch,
    setValue,
    formState: { errors },
  } = useFormContext();
  const value = watch(name) as SignatureData | undefined;
  const error = getErrorAtPath(errors as Record<string, unknown>, name);

  return (
    <SignaturePad
      label={label}
      value={value}
      disabled={disabled}
      defaultRole={defaultRole}
      required={required}
      error={error}
      onChange={(next) => setValue(name, next, { shouldDirty: true })}
    />
  );
}
