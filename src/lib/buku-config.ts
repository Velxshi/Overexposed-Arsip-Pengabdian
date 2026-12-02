// Aman diimpor dari komponen client (tidak menyentuh database).

export const BUKU_JUDUL_MAKS = 500;
export const BUKU_JENIS_MAKS = 100; // sama dengan buku.kategori (VarChar 100)
export const BUKU_PENERBIT_MAKS = 200; // sama dengan buku.penerbit (VarChar 200)
export const BUKU_ISBN_MAKS = 50; // sama dengan buku.isbn (VarChar 50)

// ISBN: angka (boleh dengan tanda hubung/spasi), diakhiri angka atau X, minimal 10 karakter.
export function isbnValid(isbn: string): boolean {
  return /^[0-9][0-9\- ]{8,}[0-9Xx]$/.test(isbn.trim());
}

// Pilihan Jenis Buku di formulir (kolom buku.kategori).
export const BUKU_JENIS_SARAN = ["Buku Ajar", "Buku Referensi", "Monograf", "Bunga Rampai", "Book Chapter"];

/**
 * Teks jenis yang ditampilkan. SINTA menyimpan kategori dengan huruf kapital semua ("BUKU AJAR"),
 * sedangkan input manual berupa "Buku Ajar", jadi keduanya disamakan ke "Buku Ajar".
 */
export function labelJenis(jenis: string | null | undefined): string {
  const s = (jenis ?? "").trim();
  if (!s) return "-";
  return s.toLowerCase().replace(/(^|[\s/-])(\p{L})/gu, (_, awal: string, huruf: string) => awal + huruf.toUpperCase());
}
