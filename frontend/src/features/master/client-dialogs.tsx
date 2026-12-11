"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useClientsAddContact, useClientsUpdate, useClientsUpdateContact } from "@/lib/api/generated/endpoints/clients/clients";
import type { ClientDetailDto, ClientDetailDtoClientContactsByClientItem } from "@/lib/api/generated/model";
import { invalidateResource } from "@/lib/query-keys";
import { FormDialog, SELECT, opt } from "./form-dialog";

/** Ubah data klien. Kolom yang dikosongkan tidak diubah (backend tidak menerima nilai kosong). Status relasi lewat tombol aksi. */
export function ClientEditDialog({ client, onClose }: { client: ClientDetailDto; onClose: () => void }) {
  const qc = useQueryClient();
  const update = useClientsUpdate();
  const [entityType, setEntityType] = useState(client.entityType);
  return (
    <FormDialog title={`Ubah ${client.clientCode}`} description="Status klien berubah lewat tombol aksi, bukan dari form ini." onClose={onClose}
      onSubmit={async (fd) => {
        await update.mutateAsync({ id: client.id, data: {
          legalName: opt(fd, "legalName"), entityType, brandName: opt(fd, "brandName"), nib: opt(fd, "nib"),
          phone: opt(fd, "phone"), email: opt(fd, "email"), address: opt(fd, "address"),
        } });
        await invalidateResource(qc, "clients");
        toast.success("Data klien diperbarui");
      }}>
      <div className="space-y-1.5"><Label htmlFor="c-name">Nama badan usaha / perorangan *</Label><Input id="c-name" name="legalName" required maxLength={200} defaultValue={client.legalName} /></div>
      <div className="space-y-1.5"><Label htmlFor="c-type">Jenis</Label>
        <select id="c-type" className={SELECT} value={entityType} onChange={(e) => setEntityType(e.target.value as typeof entityType)}>
          <option value="badan_usaha">Badan usaha</option><option value="perorangan">Perorangan</option>
        </select></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="c-brand">Merek</Label><Input id="c-brand" name="brandName" maxLength={200} defaultValue={client.brandName ?? ""} /></div>
        <div className="space-y-1.5"><Label htmlFor="c-nib">NIB</Label><Input id="c-nib" name="nib" maxLength={50} defaultValue={client.nib ?? ""} /></div>
        <div className="space-y-1.5"><Label htmlFor="c-phone">Telepon</Label><Input id="c-phone" name="phone" inputMode="tel" maxLength={30} defaultValue={client.phone ?? ""} /></div>
        <div className="space-y-1.5"><Label htmlFor="c-email">Email</Label><Input id="c-email" name="email" type="email" defaultValue={client.email ?? ""} /></div>
      </div>
      <div className="space-y-1.5"><Label htmlFor="c-addr">Alamat</Label><Textarea id="c-addr" name="address" maxLength={1000} defaultValue={client.address ?? ""} /></div>
    </FormDialog>
  );
}

/** Tambah atau ubah kontak klien (FR-KL kontak). `contact` kosong = kontak baru. */
export function ContactDialog({ clientId, contact, onClose }: { clientId: string; contact?: ClientDetailDtoClientContactsByClientItem; onClose: () => void }) {
  const qc = useQueryClient();
  const add = useClientsAddContact();
  const upd = useClientsUpdateContact();
  const [primary, setPrimary] = useState(contact?.isPrimary ?? false);
  return (
    <FormDialog title={contact ? "Ubah kontak" : "Tambah kontak"} onClose={onClose}
      onSubmit={async (fd) => {
        const data = { name: String(fd.get("name")).trim(), position: opt(fd, "position"), phoneWa: opt(fd, "phoneWa"), email: opt(fd, "email"), isPrimary: primary };
        if (contact) await upd.mutateAsync({ id: clientId, contactId: contact.id, data });
        else await add.mutateAsync({ id: clientId, data });
        await invalidateResource(qc, "clients");
        toast.success(contact ? "Kontak diperbarui" : "Kontak ditambahkan");
      }}>
      <div className="space-y-1.5"><Label htmlFor="k-name">Nama *</Label><Input id="k-name" name="name" required maxLength={200} defaultValue={contact?.name ?? ""} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="k-pos">Jabatan</Label><Input id="k-pos" name="position" maxLength={100} defaultValue={contact?.position ?? ""} /></div>
        <div className="space-y-1.5"><Label htmlFor="k-wa">WhatsApp</Label><Input id="k-wa" name="phoneWa" inputMode="tel" maxLength={30} defaultValue={contact?.phoneWa ?? ""} /></div>
      </div>
      <div className="space-y-1.5"><Label htmlFor="k-mail">Email</Label><Input id="k-mail" name="email" type="email" defaultValue={contact?.email ?? ""} /></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={primary} onChange={(e) => setPrimary(e.target.checked)} /> Kontak utama</label>
    </FormDialog>
  );
}
