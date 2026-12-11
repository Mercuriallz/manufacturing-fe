"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BlockedReasons } from "@/components/app/blocked-reasons";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useDelayReasonsList, useTasksSetDelayReason } from "@/lib/api/generated/endpoints/tasks/tasks";
import type { TaskDetailDto } from "@/lib/api/generated/model";
import { invalidateTasks } from "@/lib/query-keys";

const PARTY: Record<string, string> = { klien: "Klien", perusahaan: "Perusahaan", eksternal: "Eksternal" };

/**
 * Penyebab tertunda (BRD §23, FR-TK-03). Wajib diisi sebelum tugas diubah menjadi "Menunggu klien/internal" atau
 * "Perlu revisi", dan sebaiknya juga saat tugas terlambat. "Lainnya" wajib catatan. Aturan dijaga backend.
 */
export function DelayReasonCard({ task, canEdit }: { task: TaskDetailDto; canEdit: boolean }) {
  const qc = useQueryClient();
  const reasons = useDelayReasonsList();
  const save = useTasksSetDelayReason();
  const [reasonId, setReasonId] = useState(task.delayReasonId ?? "");
  const [note, setNote] = useState(task.delayNote ?? "");
  const [error, setError] = useState<unknown>(null);
  const list = reasons.data?.data.data ?? [];
  const selected = list.find((r) => r.id === reasonId);
  const dirty = reasonId !== (task.delayReasonId ?? "") || note !== (task.delayNote ?? "");
  const needs = task.isOverdue || ["menunggu_klien", "menunggu_internal", "revisi"].includes(task.status);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await save.mutateAsync({ id: task.id, data: { delayReasonId: reasonId || null, note: note.trim() || undefined } });
      await invalidateTasks(qc);
      toast.success(reasonId ? "Penyebab tercatat" : "Penyebab dihapus");
    } catch (err) {
      setError(err);
    }
  }

  return (
    <form onSubmit={submit} className="mb-4 space-y-3 rounded-lg border p-4" aria-label="Penyebab tertunda">
      <div>
        <p className="text-sm font-medium">Penyebab tertunda</p>
        <p className="text-xs text-muted-foreground">
          {needs && !task.delayReasonId
            ? "Tugas ini terlambat atau sedang menunggu. Catat penyebabnya agar Direktur tahu pihak yang perlu menindaklanjuti."
            : "Wajib diisi sebelum status diubah menjadi menunggu klien, menunggu internal, atau perlu revisi."}
        </p>
      </div>
      {canEdit ? (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="dr-reason">Kategori</Label>
            <select id="dr-reason" className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={reasonId} onChange={(e) => setReasonId(e.target.value)} disabled={reasons.isPending}>
              <option value="">Belum dipilih</option>
              {list.map((r) => <option key={r.id} value={r.id}>{r.name} ({PARTY[r.party] ?? r.party})</option>)}
            </select>
          </div>
          {reasonId && (
            <div className="space-y-1.5">
              <Label htmlFor="dr-note">Catatan{selected?.requiresNote ? " *" : ""}</Label>
              <Textarea id="dr-note" rows={2} required={selected?.requiresNote} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          )}
          {error != null && <BlockedReasons error={error} />}
          <Button type="submit" size="sm" disabled={!dirty || save.isPending}>{save.isPending ? "Menyimpan…" : "Simpan penyebab"}</Button>
        </>
      ) : (
        <p className="text-sm">{list.find((r) => r.id === task.delayReasonId)?.name ?? "Belum dicatat"}{task.delayNote ? ` · ${task.delayNote}` : ""}</p>
      )}
    </form>
  );
}
