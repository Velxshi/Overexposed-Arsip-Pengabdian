import { normTeks } from "@/lib/kunci";

/**
 * Pencocokan cadangan saat kunci tidak ketemu (PRD 5.3): judul sama pada tahun yang sama, dan nomor
 * (ISBN atau nomor permohonan) kosong di salah satu sisi. `calon` sudah dibatasi ke tahun yang sama.
 * Lebih dari satu yang cocok dianggap tidak jelas, jadi tidak ada yang dipilih.
 * Padanannya di crawler: `kunci_serupa` di loader.py.
 */
export function pilihSerupa<T extends { judul: string }>(
  calon: T[],
  judul: string,
  nomor: string | null,
  ambilNomor: (baris: T) => string | null,
): T | null {
  const cocok = calon.filter(
    (c) => normTeks(c.judul) === normTeks(judul) && (!nomor?.trim() || !ambilNomor(c)?.trim()),
  );
  return cocok.length === 1 ? cocok[0] : null;
}
