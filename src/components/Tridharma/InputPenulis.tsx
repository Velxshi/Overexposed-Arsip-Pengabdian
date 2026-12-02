"use client";

import { cn } from "@/lib/utils";
import { PENULIS_MAKS, parsePenulis as periksaPenulis } from "@/lib/kegiatan-form";

// Ubah teks "Penulis A; Penulis B; Penulis C" menjadi daftar nama (urutan dipertahankan)
export function parsePenulis(teks: string): string[] {
  return teks
    .split(";")
    .map((n) => n.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

// Isian nama dalam SATU baris, dipisah titik koma (;).
// Dipakai formulir publikasi, penelitian, pengabdian, HKI, dan buku.
export default function InputPenulis({
  id = "penulis",
  sebutan = "Penulis",
  nilai,
  onChange,
  terkunci = false,
  wajib = true,
  periksa = false,
  maksKarakter = 1000,
  catatan,
  className,
  jarak = "mt-5",
}: {
  id?: string;
  /** Label isian sekaligus penanda urutan, misalnya "Inventor". */
  sebutan?: string;
  nilai: string;
  onChange: (v: string) => void;
  terkunci?: boolean; // true = hanya menampilkan
  wajib?: boolean; // hanya penanda bintang, pemeriksaan ada di formulir
  periksa?: boolean; // tampilkan peringatan nama ganda dan batas jumlah nama
  maksKarakter?: number;
  catatan?: string; // kalimat tambahan di bawah contoh
  className: string; // kelas input dari formulir (supaya tampilannya sama)
  jarak?: string;
}) {
  const hasil = periksa ? periksaPenulis(nilai) : null;
  const daftar = hasil ? hasil.penulis.map((p) => p.nama) : parsePenulis(nilai);
  const duplikat = hasil?.duplikat ?? [];
  const kebanyakan = periksa && daftar.length > PENULIS_MAKS;
  const kecil = sebutan.toLowerCase();
  const contoh = `${sebutan} A; ${sebutan} B; ${sebutan} C`;

  return (
    <div className={cn("flex flex-col gap-1.5", jarak)}>
      <label htmlFor={id} className="text-sm font-bold leading-5 text-[var(--color-text-ink)]">
        {sebutan} {wajib && !terkunci && <span className="text-[var(--color-danger-solid)]">*</span>}
      </label>
      <input
        id={id}
        name={id}
        value={nilai}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.preventDefault(); // Enter tidak mengirim formulir saat mengetik nama
        }}
        disabled={terkunci}
        maxLength={maksKarakter}
        placeholder={contoh}
        aria-invalid={duplikat.length > 0 || kebanyakan || undefined}
        className={className}
      />
      {!terkunci && (
        <p className="text-xs leading-4 text-[var(--color-text-ink)]">
          Tulis semua {kecil} dalam satu baris, pisahkan dengan titik koma (;). Urutan penulisan menentukan urutan {kecil}:
          nama paling kiri adalah {kecil} pertama. {catatan}
          <span className="block font-semibold">Contoh: {contoh}</span>
        </p>
      )}

      {duplikat.length > 0 && (
        <p role="alert" className="text-[13px] font-medium text-[var(--color-danger-solid)]">
          Nama ganda: {duplikat.join(", ")}. Tulis setiap nama satu kali.
        </p>
      )}
      {kebanyakan && (
        <p role="alert" className="text-[13px] font-medium text-[var(--color-danger-solid)]">
          {sebutan} maksimal {PENULIS_MAKS} orang.
        </p>
      )}

      {daftar.length > 0 && (
        <ol className="mt-1 flex flex-wrap gap-2" aria-label={`Urutan ${kecil}`}>
          {daftar.map((nama, i) => (
            <li
              key={`${nama}-${i}`}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] px-3 py-1.5 text-xs"
            >
              <span className="rounded-full bg-[var(--color-tint-sky)] px-2 py-0.5 text-[11px] font-bold tracking-[0.44px] text-[var(--color-text-ink)] ring-1 ring-inset ring-[var(--color-primary-strong)]/25">
                {sebutan} {i + 1}
              </span>
              <span className={cn("font-semibold text-[var(--color-text-ink)]")}>{nama}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
