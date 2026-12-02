import { normNama } from "@/lib/kunci";

/**
 * Kata-kata nama yang sudah dinormalisasi. Inisial yang ditulis menyatu ("MI Ardimansyah") dipecah per huruf,
 * kecuali bila seluruh teks huruf besar, karena "ALI" di nama bergaya SINTA bukan inisial.
 */
function kataNama(nama: string): string[] {
  const adaHurufKecil = /\p{Ll}/u.test(nama);
  const dipecah = adaHurufKecil ? nama.replace(/(?<!\p{L})\p{Lu}{2,3}(?![\p{L}.])/gu, (s) => [...s].join(" ")) : nama;
  return normNama(dipecah).split(" ").filter(Boolean);
}

/**
 * Nama yang sama walau urutan katanya beda atau sebagian disingkat: "Ardimansyah, M. Iqbal" cocok dengan
 * "Mochamad Iqbal Ardimansyah". Jumlah kata harus sama dan minimal satu kata sama utuh.
 */
function namaSama(a: string[], b: string[]): boolean {
  if (a.length === 0 || a.length !== b.length) return false;
  const sisa = [...b];
  const belum: string[] = [];
  let utuh = 0;
  for (const kata of a) {
    const i = sisa.indexOf(kata);
    if (i === -1) {
      belum.push(kata);
      continue;
    }
    sisa.splice(i, 1);
    if (kata.length > 1) utuh++;
  }
  for (const kata of belum) {
    const i = sisa.findIndex((lain) => (kata.length === 1 || lain.length === 1) && kata[0] === lain[0]);
    if (i === -1) return false;
    sisa.splice(i, 1);
  }
  return utuh > 0;
}

/** Dua nama orang yang sama menurut aturan di atas, termasuk yang disingkat. */
export function namaMirip(a: string, b: string): boolean {
  return namaSama(kataNama(a), kataNama(b));
}

function sudahAda(teks: string, nama: string): boolean {
  const target = kataNama(nama);
  const perTitikKoma = teks.split(";");
  const perKoma = teks.split(/[;,]/);
  // Pasangan bersebelahan menangkap "Nama Belakang, Nama Depan" di teks yang dipisah koma.
  const pasangan = perKoma.slice(1).map((bagian, i) => `${perKoma[i]} ${bagian}`);
  return [...perTitikKoma, ...perKoma, ...pasangan].some((bagian) => namaSama(kataNama(bagian), target));
}

/**
 * Menambahkan nama dosen di akhir teks nama (penulis atau inventor) saat dia ditautkan ke data yang sudah ada
 * (PRD 5.7). Pemisah mengikuti teks yang ada. Mengembalikan null bila teks tidak perlu diubah.
 */
export function tambahNamaKeTeks(teks: string | null | undefined, nama: string | null | undefined): string | null {
  const bersih = (nama ?? "").replace(/;/g, " ").replace(/\s+/g, " ").trim();
  if (!normNama(bersih)) return null;

  const lama = (teks ?? "").trim().replace(/[;,\s]+$/, "");
  if (!lama) return bersih;
  if (sudahAda(lama, bersih)) return null;

  const pemisah = !lama.includes(";") && lama.includes(",") ? "," : ";";
  // Di teks berpemisah koma, gelar setelah koma akan terbaca sebagai nama lain.
  const tambahan = pemisah === "," ? bersih.split(",")[0].trim() : bersih;
  return `${lama}${pemisah} ${tambahan}`;
}
