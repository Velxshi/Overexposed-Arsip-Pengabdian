import Link from "next/link";

import type { ApiDosenDetail } from "@/lib/tridarma-api-client";
import { formatTanggalWib, tridharmaCardClass } from "@/components/Tridharma/TridharmaPageComponents";

// Label sesuai yang disimpan crawler. Disusun 2x2: baris SINTA di atas, baris afiliasi di bawah.
const SKOR = ["SINTA Score Overall", "SINTA Score 3Yr", "Affil Score", "Affil Score 3Yr"];

// Urutan baris mengikuti tabel di halaman profil SINTA, bukan urutan abjad dari API.
const URUTAN_METRIK = ["Article", "Citation", "Cited Document", "H-Index", "i10-Index", "G-Index"];
const SUMBER = [
  { kunci: "scopus", label: "Scopus" },
  { kunci: "gscholar", label: "Google Scholar" },
  { kunci: "wos", label: "WOS" },
] as const;

const formatAngka = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });
const angka = (n: number | null | undefined) => (typeof n === "number" ? formatAngka.format(n) : "-");

export default function RingkasanSinta({
  profil,
  milikSendiri,
}: {
  profil: ApiDosenDetail;
  milikSendiri: boolean;
}) {
  const nilai = new Map(profil.skor.map((s) => [s.label, s.nilai]));
  const urutan = (label: string) => {
    const i = URUTAN_METRIK.indexOf(label);
    return i === -1 ? URUTAN_METRIK.length : i;
  };
  const metrik = [...profil.metrik].sort((a, b) => urutan(a.label) - urutan(b.label));
  const kosong = profil.skor.length === 0 && metrik.length === 0;

  return (
    <section aria-labelledby="judul-sinta" className={tridharmaCardClass}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-6 pb-4 pt-5">
        <h2 id="judul-sinta" className="font-heading text-lg font-bold leading-7 text-[var(--color-text-ink)]">
          Skor dan Metrik SINTA
        </h2>
        {profil.last_synced_at && (
          <p className="text-[13px] leading-[18px] text-[var(--color-text-secondary)]">
            Diperbarui {formatTanggalWib(new Date(profil.last_synced_at))}
          </p>
        )}
      </div>

      {kosong ? (
        <p className="px-6 pb-6 text-sm text-[var(--color-text-secondary)]">
          {milikSendiri ? (
            <>
              Belum ada data SINTA. Tarik data lewat tombol Tarik Data SINTA di{" "}
              <Link
                href="/tridharma/publikasi"
                className="font-semibold text-[var(--color-primary-strong)] underline"
              >
                halaman Publikasi
              </Link>
              .
            </>
          ) : (
            "Data SINTA dosen ini belum ditarik."
          )}
        </p>
      ) : (
          <div className="grid grid-cols-1 border-t border-[var(--color-tint-primary)] xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <dl className="grid auto-rows-fr grid-cols-2 gap-3 p-4">
              {SKOR.map((label) => (
                <div
                  key={label}
                  className="flex flex-col justify-between gap-2 rounded-lg bg-[var(--color-tint-primary)] p-4"
                >
                  <dt className="text-xs font-semibold leading-4 text-[var(--color-text-secondary)]">{label}</dt>
                  <dd className="font-heading text-[28px] font-bold leading-9 tracking-[-0.7px] tabular-nums text-[var(--color-primary-strong)]">
                    {angka(nilai.get(label))}
                  </dd>
                </div>
              ))}
            </dl>

            {metrik.length > 0 && (
              <div className="min-w-0 overflow-x-auto border-t border-[var(--color-tint-primary)] xl:border-l xl:border-t-0">
                <table className="h-full w-full min-w-[420px] text-sm">
                  <caption className="sr-only">Metrik publikasi menurut Scopus, Google Scholar, dan WOS</caption>
                  <thead>
                    <tr className="bg-[var(--color-tint-neutral)] text-xs font-bold text-[var(--color-text-secondary)]">
                      <th scope="col" className="px-6 py-3 text-left">
                        Indikator
                      </th>
                      {SUMBER.map((s) => (
                        <th key={s.kunci} scope="col" className="px-4 py-3 text-right last:pr-6">
                          {s.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {metrik.map((m) => (
                      <tr key={m.label} className="border-t border-[var(--color-tint-primary)]">
                        <th scope="row" className="px-6 py-3 text-left font-semibold text-[var(--color-text-ink)]">
                          {m.label}
                        </th>
                        {SUMBER.map((s) => (
                          <td
                            key={s.kunci}
                            className="px-4 py-3 text-right tabular-nums text-[var(--color-text-ink)] last:pr-6"
                          >
                            {angka(m[s.kunci])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
      )}
    </section>
  );
}
