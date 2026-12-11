"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BlockedReasons } from "@/components/app/blocked-reasons";
import { ClientSelect } from "@/components/app/client-select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { usePurchaseOrdersCreate, usePurchaseOrdersList } from "@/lib/api/generated/endpoints/purchase-orders/purchase-orders";
import type { CreatePoDtoPoType } from "@/lib/api/generated/model";
import { poType } from "@/lib/format/status";
import { invalidatePo } from "@/lib/query-keys";
import { DecimalInput, decimalOrUndefined } from "./decimal-input";

const SELECT = "h-9 w-full rounded-md border bg-background px-3 text-sm";
const TYPES = Object.keys(poType) as CreatePoDtoPoType[];
/** PO tanpa item: nilai total diisi langsung (BPOM, Desain). Jenis lain dihitung sistem dari item. */
const VALUE_ONLY: CreatePoDtoPoType[] = ["bpom", "desain"];

/**
 * Buat PO draft (FR-PO-01). Item ditambahkan di halaman detail. Persen Deposit/DP dikosongkan = default dari konfigurasi backend.
 * Aturan (Parsial wajib Induk, sisa komitmen, dst.) ditegakkan backend dan ditampilkan lewat `BlockedReasons`.
 */
export function PoCreateDialog({ fixedParent, onClose }: { fixedParent?: { id: string; poNo: string; clientId: string }; onClose: () => void }) {
  const qc = useQueryClient();
  const router = useRouter();
  const create = usePurchaseOrdersCreate();
  const [type, setType] = useState<CreatePoDtoPoType>(fixedParent ? "parsial" : "sekaligus");
  const [clientId, setClientId] = useState(fixedParent?.clientId ?? "");
  const [parentId, setParentId] = useState(fixedParent?.id ?? "");
  const [stageNo, setStageNo] = useState("");
  const [terms, setTerms] = useState("");
  const [deposit, setDeposit] = useState("");
  const [dp, setDp] = useState("");
  const [total, setTotal] = useState("");
  const [error, setError] = useState<unknown>(null);
  const parents = usePurchaseOrdersList({ poType: "induk", status: "aktif", pageSize: 100 }, { query: { enabled: type === "parsial" && !fixedParent } });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const parent = (parents.data?.data.data ?? []).find((p) => p.id === parentId);
      const res = await create.mutateAsync({
        data: {
          poType: type,
          clientId: type === "parsial" && parent ? parent.clientId : clientId,
          parentPoId: type === "parsial" ? parentId || undefined : undefined,
          stageNo: type === "parsial" && stageNo ? Number(stageNo) : undefined,
          paymentTerms: terms.trim() || undefined,
          depositPct: type === "induk" ? decimalOrUndefined(deposit) : undefined,
          dpPct: type === "sekaligus" || type === "parsial" ? decimalOrUndefined(dp) : undefined,
          totalValue: VALUE_ONLY.includes(type) ? decimalOrUndefined(total) : undefined,
        },
      });
      await invalidatePo(qc);
      toast.success("PO draft dibuat");
      onClose();
      router.push(`/po/${res.data.id}`);
    } catch (err) {
      setError(err);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <form onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Purchase Order baru</DialogTitle>
            <DialogDescription>Dibuat sebagai draft. Item produk ditambahkan di halaman detail, lalu PO diajukan untuk verifikasi.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="po-type">Jenis PO *</Label>
            <select id="po-type" className={SELECT} value={type} disabled={!!fixedParent} onChange={(e) => setType(e.target.value as CreatePoDtoPoType)}>
              {TYPES.map((t) => <option key={t} value={t}>{poType[t]}</option>)}
            </select>
            <p className="text-xs text-muted-foreground">Jenis tidak dapat diubah setelah PO diajukan.</p>
          </div>
          {type === "parsial" ? (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="po-parent">PO Induk *</Label>
                {fixedParent ? <p className="text-sm font-medium">{fixedParent.poNo}</p> : (
                  <select id="po-parent" required className={SELECT} value={parentId} onChange={(e) => setParentId(e.target.value)}>
                    <option value="">{parents.isPending ? "Memuat…" : "Pilih PO Induk aktif"}</option>
                    {(parents.data?.data.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.poNo} · {p.client.legalName}</option>)}
                  </select>
                )}
                <p className="text-xs text-muted-foreground">PO Parsial selalu terhubung ke PO Induk. Total qty tidak boleh melebihi sisa komitmen.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="po-stage">Nomor tahap</Label>
                <Input id="po-stage" inputMode="numeric" value={stageNo} onChange={(e) => setStageNo(e.target.value.replace(/\D/g, ""))} />
              </div>
            </>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="po-client">Klien *</Label>
              <ClientSelect id="po-client" required value={clientId} onChange={setClientId} />
            </div>
          )}
          {VALUE_ONLY.includes(type) && (
            <div className="space-y-1.5">
              <Label htmlFor="po-total">Nilai total (Rp) *</Label>
              <DecimalInput id="po-total" required value={total} onChange={setTotal} />
            </div>
          )}
          {type === "induk" && (
            <div className="space-y-1.5">
              <Label htmlFor="po-dep">Deposit (%)</Label>
              <DecimalInput id="po-dep" value={deposit} onChange={setDeposit} placeholder="Kosong = default sistem" />
            </div>
          )}
          {(type === "sekaligus" || type === "parsial") && (
            <div className="space-y-1.5">
              <Label htmlFor="po-dp">Uang muka / DP (%)</Label>
              <DecimalInput id="po-dp" value={dp} onChange={setDp} placeholder="Kosong = default sistem" />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="po-terms">Termin pembayaran</Label>
            <Textarea id="po-terms" rows={2} value={terms} onChange={(e) => setTerms(e.target.value)} />
          </div>
          {error != null && <BlockedReasons error={error} />}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={create.isPending || (type !== "parsial" && !clientId) || (type === "parsial" && !parentId)}>
              {create.isPending ? "Menyimpan…" : "Buat PO draft"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
