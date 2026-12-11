"use client";

import { Eraser } from "lucide-react";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Button } from "@/components/ui/button";

export interface SignaturePadHandle {
  /** PNG transparan, atau null bila belum ada goresan. */
  toDataUrl: () => string | null;
  clear: () => void;
}

/** Kanvas tanda tangan tangan: mouse, sentuh, dan pena lewat pointer events. Menghasilkan PNG transparan. */
export function SignaturePad({ handle, onChange }: { handle: Ref<SignaturePadHandle>; onChange?: (hasInk: boolean) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [hasInk, setHasInk] = useState(false);

  useEffect(() => {
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#111827";
  }, []);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvas.current!;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  };
  function down(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const { x, y } = point(e);
    const ctx = canvas.current!.getContext("2d")!;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 0.01, y);
    ctx.stroke();
  }
  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const { x, y } = point(e);
    const ctx = canvas.current!.getContext("2d")!;
    ctx.lineTo(x, y);
    ctx.stroke();
    if (!hasInk) {
      setHasInk(true);
      onChange?.(true);
    }
  }
  const up = () => { drawing.current = false; };
  const clear = () => {
    const c = canvas.current!;
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    setHasInk(false);
    onChange?.(false);
  };
  useImperativeHandle(handle, () => ({ toDataUrl: () => (hasInk ? canvas.current!.toDataURL("image/png") : null), clear }));

  return (
    <div className="space-y-2">
      <canvas
        ref={canvas}
        width={560}
        height={200}
        aria-label="Area tanda tangan"
        className="h-40 w-full touch-none rounded-md border bg-white"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      />
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Gambar tanda tangan Anda di dalam kotak.</span>
        <Button type="button" variant="ghost" size="sm" onClick={clear}><Eraser /> Hapus</Button>
      </div>
    </div>
  );
}
