// Konstanta dan tipe pengajaran yang aman dipakai di Client Component (PRD 5.4).

export type Semester = "Ganjil" | "Genap";
export type JenisBerkas =
  | "RPS"
  | "Slide"
  | "UTS"
  | "UAS"
  | "Kuis"
  | "Presensi"
  | "Nilai"
  | "Modul";

export const SEMESTER_OPSI: Semester[] = ["Ganjil", "Genap"];
export const JENIS_BERKAS_OPSI: JenisBerkas[] = [
  "RPS",
  "Slide",
  "UTS",
  "UAS",
  "Kuis",
  "Presensi",
  "Nilai",
  "Modul",
];

export const BERKAS_JUDUL_MAKS = 100;

const RE_TAUTAN_SKEMA = /(?:https?|ftp|mailto):\/\/|\b(?:https?|ftp):/i;
const RE_TAUTAN_WWW = /\bwww\.[a-z0-9-]+(?:\.[a-z]{2,})/i;
const RE_TAUTAN_DOMAIN =
  /\b[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.(?:com|net|org|edu|gov|ac\.id|co\.id|or\.id|go\.id|sch\.id|id|io|ly|be|me|gg|to|info|biz|xyz|app|dev|site|online|cloud)(?:\/|\b)/i;

/** Mengembalikan true jika teks mengandung tautan/URL (http, www, atau domain umum). */
export function mengandungTautan(teks: string): boolean {
  return (
    RE_TAUTAN_SKEMA.test(teks) ||
    RE_TAUTAN_WWW.test(teks) ||
    RE_TAUTAN_DOMAIN.test(teks)
  );
}

/** Validasi judul berkas pengajaran opsional. Mengembalikan pesan galat atau null jika valid. */
export function validasiJudulBerkasOpsional(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (Array.from(trimmed).length > BERKAS_JUDUL_MAKS) {
    return `Judul berkas maksimal ${BERKAS_JUDUL_MAKS} karakter.`;
  }
  if (mengandungTautan(trimmed)) {
    return "Judul berkas tidak boleh berisi tautan atau URL. Masukkan tautan pada kolom Link.";
  }
  return null;
}

/** Tahun ajaran saat ini, mis. "2026/2027" untuk Juli 2026 ke atas. */
export function tahunAjaranSekarang(now = new Date()): string {
  const y = now.getFullYear();
  const awal = now.getMonth() >= 6 ? y : y - 1;
  return `${awal}/${awal + 1}`;
}
