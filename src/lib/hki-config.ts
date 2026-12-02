// Aman diimpor dari komponen client (tidak menyentuh database).

export const HKI_JUDUL_MAKS = 500;
export const HKI_JENIS_MAKS = 100; // sama dengan iprs.jenis (VarChar 100)
// HKI yang diinput manual belum melewati verifikasi, jadi statusnya "Didaftar" (kuning di daftar).
export const HKI_STATUS_AWAL = "Didaftar";

// Pilihan Tipe HKI di formulir.
export const HKI_TIPE_SARAN = [
  "Hak Cipta",
  "Paten",
  "Paten Sederhana",
  "Merek",
  "Desain Industri",
  "Rahasia Dagang",
  "Desain Tata Letak Sirkuit Terpadu",
  "Perlindungan Varietas Tanaman",
];

export type KategoriStatus = "disetujui" | "proses" | "lain";

/**
 * Mengelompokkan status HKI (nilai bebas dari SINTA atau input manual) untuk warna badge
 * dan hitungan "Telah Disetujui". Kolom iprs.status berupa teks bebas, jadi dikenali lewat kata kunci.
 */
export function kategoriStatus(status: string | null | undefined): KategoriStatus {
  const s = (status ?? "").trim();
  if (!s) return "lain";
  if (/tidak|tolak|reject|batal|expired|kedaluwarsa/i.test(s)) return "lain";
  if (/grant|diterima|disetujui|setuju|dikabul|disahkan|approved|accepted/i.test(s)) return "disetujui";
  if (/daftar|regist|diajukan|ajukan|submit|proses|publish|diumumkan|review|permohonan|pending/i.test(s)) return "proses";
  return "lain";
}

/** Teks status yang ditampilkan: istilah SINTA umum diterjemahkan, selebihnya apa adanya. */
export function labelStatus(status: string | null | undefined): string {
  const s = (status ?? "").trim();
  if (!s) return "-";
  if (/^granted$/i.test(s)) return "Diterima";
  if (/^registered$/i.test(s)) return "Didaftar";
  return s;
}
