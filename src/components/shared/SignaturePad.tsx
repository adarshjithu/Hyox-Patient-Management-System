"use client";

import { useEffect, useRef, useState } from "react";
import { Eraser, PenTool } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { SignatureData } from "@/types";
import { cn } from "@/lib/utils";

interface SignaturePadProps {
  label: string;
  value?: SignatureData;
  onChange: (next: SignatureData) => void;
  disabled?: boolean;
  defaultRole?: string;
  required?: boolean;
  error?: string;
}

export function SignaturePad({
  label,
  value,
  onChange,
  disabled = false,
  defaultRole = "",
  required = false,
  error,
}: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [drawing, setDrawing] = useState(false);

  const current: SignatureData = {
    dataUrl: value?.dataUrl || "",
    signerName: value?.signerName || "",
    signerRole: value?.signerRole || defaultRole,
    signedAt: value?.signedAt || "",
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (current.dataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = current.dataUrl;
    }
  }, [current.dataUrl]);

  function getPoint(
    e: React.PointerEvent<HTMLCanvasElement>
  ): { x: number; y: number } {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (disabled) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getPoint(e);
    ctx.strokeStyle = "#0f2942";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    setDrawing(true);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing || disabled) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const { x, y } = getPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  function handlePointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing || disabled) return;
    setDrawing(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture already released
    }
    const dataUrl = canvas.toDataURL("image/png");
    const nowStamp = current.signedAt || new Date().toISOString().slice(0, 16);
    onChange({
      ...current,
      dataUrl,
      signedAt: nowStamp,
    });
  }

  function handleClear() {
    if (disabled) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    onChange({
      ...current,
      dataUrl: "",
      signedAt: "",
    });
  }

  return (
    <div
      className={cn(
        "rounded-md border border-slate-200 bg-white p-3 space-y-2.5",
        error && "border-red-400"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <Label className="text-xs font-semibold text-[#0f2942] flex items-center gap-1.5">
          <PenTool className="size-3.5 text-[#0e6f85]" />
          <span>{label}</span>
          {required && <span className="text-red-600">*</span>}
        </Label>
        {!disabled && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={handleClear}
            className="text-slate-500 hover:text-slate-900"
          >
            <Eraser className="size-3" />
            <span>Clear</span>
          </Button>
        )}
      </div>

      {disabled ? (
        <div className="h-24 w-full rounded border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden">
          {current.dataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={current.dataUrl}
              alt={`${label} signature`}
              className="max-h-20 object-contain"
            />
          ) : (
            <span className="text-xs text-slate-400">No drawn signature recorded</span>
          )}
        </div>
      ) : (
        <div className="relative rounded border border-dashed border-slate-300 bg-slate-50/60 overflow-hidden">
          <canvas
            ref={canvasRef}
            width={420}
            height={110}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="w-full h-24 touch-none cursor-crosshair block"
          />
          {!current.dataUrl && (
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[11px] text-slate-400">
              Sign here using mouse or touch
            </span>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div>
          <Label className="text-[11px] text-slate-500">Signer Name</Label>
          <Input
            value={current.signerName}
            disabled={disabled}
            onChange={(e) =>
              onChange({
                ...current,
                signerName: e.target.value,
                signedAt:
                  current.signedAt ||
                  (e.target.value.trim() ? new Date().toISOString().slice(0, 16) : ""),
              })
            }
            placeholder="Full name"
            className="h-8 text-xs mt-0.5"
          />
        </div>
        <div>
          <Label className="text-[11px] text-slate-500">Signer Role</Label>
          <Input
            value={current.signerRole}
            disabled={disabled}
            onChange={(e) => onChange({ ...current, signerRole: e.target.value })}
            placeholder="Role"
            className="h-8 text-xs mt-0.5"
          />
        </div>
        <div>
          <Label className="text-[11px] text-slate-500">Date & Time</Label>
          <Input
            type="datetime-local"
            value={current.signedAt}
            disabled={disabled}
            onChange={(e) => onChange({ ...current, signedAt: e.target.value })}
            className="h-8 text-xs mt-0.5"
          />
        </div>
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
