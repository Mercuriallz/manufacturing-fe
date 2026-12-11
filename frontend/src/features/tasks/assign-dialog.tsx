"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BlockedReasons } from "@/components/app/blocked-reasons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useUserDirectory } from "@/features/users/use-user-directory";
import { useTasksAssign } from "@/lib/api/generated/endpoints/tasks/tasks";
import { invalidateTasks } from "@/lib/query-keys";

/** Mengalihkan PIC. Penunjukan tercatat (siapa, kapan, oleh siapa) dan tampil di riwayat tugas. */
export function AssignDialog({ taskId, currentPicId, onClose }: { taskId: string; currentPicId: string | null; onClose: () => void }) {
  const qc = useQueryClient();
  const directory = useUserDirectory();
  const assign = useTasksAssign();
  const [assignee, setAssignee] = useState("");
  const [error, setError] = useState<unknown>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const note = String(new FormData(e.currentTarget).get("note") ?? "").trim();
    setError(null);
    try {
      await assign.mutateAsync({ id: taskId, data: { assigneeId: assignee, note: note || undefined } });
      await invalidateTasks(qc);
      toast.success("PIC diubah");
      onClose();
    } catch (err) {
      setError(err);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Ubah PIC</DialogTitle>
            <DialogDescription>PIC saat ini: {directory.nameOf(currentPicId)}</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="a-pic">PIC baru *</Label>
            <select id="a-pic" required className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={assignee} onChange={(e) => setAssignee(e.target.value)} disabled={directory.isLoading}>
              <option value="">Pilih pengguna</option>
              {directory.options.filter((o) => o.id !== currentPicId).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>
          <div className="space-y-1.5"><Label htmlFor="a-note">Catatan</Label><Textarea id="a-note" name="note" maxLength={500} /></div>
          {error != null && <BlockedReasons error={error} />}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={assign.isPending || !assignee}>{assign.isPending ? "Menyimpan…" : "Ubah PIC"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
