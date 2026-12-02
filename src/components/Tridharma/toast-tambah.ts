import { toast } from "sonner";

type BalasanTambah = {
  message?: string;
  data?: { ditautkan?: boolean; judul?: string };
} | null;

/**
 * Pemberitahuan setelah menambah data tridarma. Memakai toast supaya tetap terbaca setelah pindah ke daftar,
 * terutama saat data yang sudah ada hanya ditautkan ke akun (PRD 8.2).
 */
export function toastTambah(body: unknown, cadangan: string) {
  const balasan = body as BalasanTambah;
  const pesan = balasan?.message ?? cadangan;

  if (!balasan?.data?.ditautkan) {
    toast.success(pesan);
    return;
  }
  toast.info(pesan, {
    description: `${balasan.data.judul ?? ""}. Isian formulir lainnya tidak dipakai.`,
    duration: 10000,
  });
}
