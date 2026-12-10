import { redirect } from "next/navigation";

/** Dashboard menyusul di Fase 5; sementara beranda mengarah ke Tugas Saya. */
export default function Home() {
  redirect("/tugas");
}
