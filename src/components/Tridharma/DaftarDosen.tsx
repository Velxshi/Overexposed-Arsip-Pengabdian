import Link from "next/link";
import { Check, ChevronRight, Users } from "lucide-react";
import { cn } from "@/lib/utils";

type Dosen = { id: number; nama: string | null; departemen: string | null };

function inisial(nama: string) {
  return nama
    .replace(/^(dr|prof|ir)\.?\s*/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase();
}

// Urutkan dosen milik akun yang login di posisi pertama tanpa menyembunyikan dosen yang sedang dipilih.
export function pilihanDosen<T extends { id: number }>(
  semua: T[],
  _tampil: number | undefined,
  saya: number | null | undefined,
): T[] {
  if (saya == null) return semua;
  return [
    ...semua.filter((d) => d.id === saya),
    ...semua.filter((d) => d.id !== saya),
  ];
}

export default function DaftarDosen({
  dosen,
  hrefBase,
  desc,
  idSaya,
  idAktif,
}: {
  dosen: Dosen[];
  hrefBase: string;
  desc?: string;
  idSaya?: number | null;
  idAktif?: number | null;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--color-tint-primary)] px-4 py-3">
        <div className="flex items-center gap-2">
          <Users className="size-[14px] text-[var(--color-primary-strong)]" aria-hidden="true" />
          <h2 className="text-base font-bold leading-6 text-[var(--color-text-ink)]">Pilih Dosen</h2>
        </div>
        <p className="text-[13px] leading-[18px] text-[var(--color-text-secondary)]">{desc ?? `${dosen.length} dosen`}</p>
      </div>

      {dosen.length === 0 ? (
        <p className="py-12 text-center text-sm text-[var(--color-text-secondary)]">Belum ada data dosen.</p>
      ) : (
        <ul className="grid max-h-[264px] grid-cols-1 gap-2 overflow-y-auto p-4 sm:grid-cols-2 xl:grid-cols-3">
          {dosen.map((d) => {
            const isSaya = d.id === idSaya;
            const isAktif = idAktif != null && d.id === idAktif;

            const konten = (
              <>
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold leading-[14px] tracking-[0.44px]",
                    isAktif
                      ? "bg-[var(--color-bg-surface)] text-[var(--color-primary-strong)]"
                      : "bg-[var(--color-tint-secondary)] text-[var(--color-primary-strong)]",
                  )}
                >
                  {inisial(d.nama ?? "?")}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "block truncate text-sm font-semibold leading-5",
                      isAktif ? "text-[var(--color-text-inverse)]" : "text-[var(--color-text-ink)]",
                    )}
                  >
                    {d.nama}
                  </span>
                  <span
                    className={cn(
                      "block truncate text-xs leading-4 tracking-[0.24px]",
                      isAktif ? "text-[#e2e8ff] dark:text-[#0b1730]" : "text-[var(--color-text-secondary)]",
                    )}
                  >
                    {d.departemen ?? "Rekayasa Perangkat Lunak"}
                  </span>
                </span>
                {isSaya && (
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold leading-[14px] tracking-[0.44px]",
                      isAktif
                        ? "bg-white/20 text-[var(--color-text-inverse)] dark:bg-[#091326]/15"
                        : "bg-[var(--color-primary-strong)] text-[var(--color-text-inverse)]",
                    )}
                  >
                    Anda
                  </span>
                )}
                {isAktif ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--color-bg-surface)] px-2.5 py-0.5 text-[11px] font-bold leading-[14px] tracking-[0.44px] text-[var(--color-primary-strong)]">
                    <Check className="size-3" aria-hidden="true" />
                    Dipilih
                  </span>
                ) : (
                  <ChevronRight className="size-4 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
                )}
              </>
            );

            return (
              <li key={d.id}>
                {isAktif ? (
                  <button
                    type="button"
                    disabled
                    aria-current="page"
                    className="flex min-h-14 w-full cursor-not-allowed items-center gap-3 rounded-lg bg-[var(--color-primary-strong)] p-3 text-left shadow-xs"
                  >
                    {konten}
                  </button>
                ) : (
                  <Link
                    href={`${hrefBase}${d.id}`}
                    className={cn(
                      "flex min-h-14 items-center gap-3 rounded-lg bg-[var(--color-tint-primary)] p-3 transition-colors hover:bg-[var(--color-tint-secondary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-strong)]",
                      isSaya && "ring-2 ring-inset ring-[var(--color-primary-strong)]",
                    )}
                  >
                    {konten}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
