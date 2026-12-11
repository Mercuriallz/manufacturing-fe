"use client";

import { Upload } from "lucide-react";
import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ApiError } from "@/lib/api/fetcher";
import { useDocumentsCreate, useDocumentsUploadUrl } from "@/lib/api/generated/endpoints/documents/documents";
import type { CreateDocumentDtoDocCategory, CreateDocumentDtoMimeType } from "@/lib/api/generated/model";
import { invalidateDocuments } from "@/lib/query-keys";

const MAX_BYTES = 25 * 1024 * 1024; // NFR-10
const ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx,.csv,image/jpeg,image/png,image/webp";
const MIME_BY_EXT: Record<string, CreateDocumentDtoMimeType> = {
  pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp",
  doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", csv: "text/csv",
};

function mimeOf(file: File): CreateDocumentDtoMimeType | undefined {
  const byType = Object.values(MIME_BY_EXT).find((m) => m === file.type);
  return byType ?? MIME_BY_EXT[file.name.split(".").pop()?.toLowerCase() ?? ""];
}

/** PUT ke presigned URL dengan progres (fetch tidak punya progres unggah, jadi XHR). Bukan panggilan ke API kita. */
function putWithProgress(url: string, file: File, headers: Record<string, string>, onProgress: (pct: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Unggah gagal (${xhr.status})`)));
    xhr.onerror = () => reject(new Error("Unggah gagal: jaringan terputus"));
    xhr.send(file);
  });
}

interface Props {
  /** Entitas yang ditautkan (mis. `tasks`/id untuk bukti task). */
  link: { entityType: string; entityId: string };
  docType: string;
  docCategory: CreateDocumentDtoDocCategory;
  label?: string;
  onUploaded?: (doc: { id: string }) => void;
}

/** Unggah 2 langkah: minta URL → PUT berkas → daftarkan dokumen bertaut. Di ponsel langsung membuka kamera. */
export function EvidenceUploader({ link, docType, docCategory, label = "Unggah bukti", onUploaded }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const qc = useQueryClient();
  const uploadUrl = useDocumentsUploadUrl();
  const create = useDocumentsCreate();

  async function onFile(file: File) {
    const mimeType = mimeOf(file);
    if (!mimeType) return toast.error("Tipe berkas tidak diizinkan. Gunakan PDF, Word, Excel, CSV, atau gambar.");
    if (file.size > MAX_BYTES) return toast.error("Ukuran berkas maksimal 25 MB.");
    try {
      setProgress(0);
      const { data: u } = await uploadUrl.mutateAsync({ data: { fileName: file.name, mimeType, size: file.size } });
      await putWithProgress(u.uploadUrl, file, u.headers, setProgress);
      const created = await create.mutateAsync({
        data: { name: file.name, docType, docCategory, storagePath: u.storagePath, mimeType, links: [link], accessLevel: "internal" },
      });
      await invalidateDocuments(qc);
      toast.success("Berkas terunggah");
      onUploaded?.({ id: created.data.id });
    } catch (e) {
      toast.error(e instanceof ApiError || e instanceof Error ? e.message : "Unggah gagal");
    } finally {
      setProgress(null);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <input ref={input} type="file" accept={ACCEPT} capture="environment" hidden
        onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
      <Button type="button" variant="outline" size="sm" disabled={progress !== null} onClick={() => input.current?.click()}>
        <Upload /> {progress === null ? label : `Mengunggah… ${progress}%`}
      </Button>
      {progress !== null && <Progress value={progress} aria-label="Progres unggah" />}
    </div>
  );
}
