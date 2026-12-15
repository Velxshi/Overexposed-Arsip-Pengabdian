import Link from "next/link";
import { AlertCircle, CheckCircle2, TableProperties } from "lucide-react";

import { cn } from "@/lib/utils";
import { tridharmaCardClass } from "@/components/Tridharma/TridharmaPageComponents";

export interface KolomTahunRekapUi {
  kunci: string;
  label: string;
  tahun: number;
}

export interface BarisRekapUi {
  no: number;
  kode: string;
  label: string;
  nilaiPerTahun: Record<string, number | undefined>;
  jumlah: number;
}

export interface TabelRekapDtpsProps {
  judul: string;
  subjudul: string;
  labelKategoriHeader: string;
  labelKelompokTahun: string;
  kolomTahun: KolomTahunRekapUi[];
  baris: BarisRekapUi[];
  totalPerTahun: Record<string, number | undefined>;
  totalJumlah: number;
  belumDikategorikanJumlah: number;
  pesanBelumDikategorikan: string;
  hrefFilterBelum: string;
}

export default function TabelRekapDtps({
  judul,
  subjudul,
  labelKategoriHeader,
  labelKelompokTahun,
  kolomTahun,
  baris,
  totalPerTahun,
  totalJumlah,
  belumDikategorikanJumlah,
  pesanBelumDikategorikan,
  hrefFilterBelum,
}: TabelRekapDtpsProps) {
  return (
    <section aria-labelledby="judul-rekap-dtps" className={tridharmaCardClass}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-4 sm:px-6">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-tint-secondary)] text-[var(--color-primary-strong)]">
            <TableProperties className="size-4.5" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="judul-rekap-dtps"
              className="text-base font-bold leading-6 text-[var(--color-text-ink)]"
            >
              {judul}
            </h2>
            <p className="mt-0.5 text-xs leading-5 text-[var(--color-text-secondary)]">
              {subjudul}
            </p>
          </div>
        </div>
        <span className="rounded-lg bg-[var(--color-tint-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--color-primary-strong)]">
          {labelKelompokTahun}
        </span>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-[620px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border-strong)] bg-[var(--color-tint-primary)]">
              <th
                scope="col"
                className="w-14 px-4 py-3.5 pl-4 text-xs font-bold uppercase tracking-[0.5px] text-[var(--color-text-secondary)] sm:pl-6"
              >
                No
              </th>
              <th
                scope="col"
                className="px-4 py-3.5 text-xs font-bold uppercase tracking-[0.5px] text-[var(--color-text-secondary)]"
              >
                {labelKategoriHeader}
              </th>
              {kolomTahun.map((kol) => (
                <th
                  key={kol.kunci}
                  scope="col"
                  className="w-28 px-4 py-3.5 text-right text-xs font-bold uppercase tracking-[0.5px] text-[var(--color-text-secondary)]"
                >
                  <span className="block text-[var(--color-text-ink)]">
                    {kol.label}
                  </span>
                  <span className="block text-[11px] font-semibold text-[var(--color-text-secondary)] tabular-nums">
                    ({kol.tahun})
                  </span>
                </th>
              ))}
              <th
                scope="col"
                className="w-28 px-4 py-3.5 pr-4 text-right text-xs font-bold uppercase tracking-[0.5px] text-[var(--color-text-ink)] sm:pr-6"
              >
                Jumlah
              </th>
            </tr>
          </thead>

          <tbody>
            {baris.map((b) => (
              <tr
                key={b.kode}
                className="border-t border-[var(--color-border-default)] transition-colors hover:bg-[var(--color-tint-primary)]/50"
              >
                <td className="px-4 py-3.5 pl-4 text-xs font-semibold text-[var(--color-text-secondary)] tabular-nums sm:pl-6">
                  {b.no}
                </td>
                <td className="px-4 py-3.5 font-medium text-[var(--color-text-ink)]">
                  {b.label}
                </td>
                {kolomTahun.map((kol) => {
                  const nilai = b.nilaiPerTahun[kol.kunci] ?? 0;
                  return (
                    <td
                      key={kol.kunci}
                      className={cn(
                        "px-4 py-3.5 text-right tabular-nums",
                        nilai > 0
                          ? "font-semibold text-[var(--color-text-ink)]"
                          : "text-[var(--color-text-muted)]",
                      )}
                    >
                      {nilai}
                    </td>
                  );
                })}
                <td className="px-4 py-3.5 pr-4 text-right font-bold text-[var(--color-text-ink)] tabular-nums sm:pr-6">
                  {b.jumlah}
                </td>
              </tr>
            ))}
          </tbody>

          <tfoot>
            <tr className="border-t-2 border-[var(--color-border-strong)] bg-[var(--color-tint-primary)] font-bold text-[var(--color-text-ink)]">
              <th
                scope="row"
                colSpan={2}
                className="px-4 py-3.5 pl-4 text-left text-sm font-bold sm:pl-6"
              >
                Jumlah
              </th>
              {kolomTahun.map((kol) => (
                <td
                  key={kol.kunci}
                  className="px-4 py-3.5 text-right text-sm font-bold tabular-nums"
                >
                  {totalPerTahun[kol.kunci] ?? 0}
                </td>
              ))}
              <td className="px-4 py-3.5 pr-4 text-right text-sm font-bold text-[var(--color-primary-strong)] tabular-nums sm:pr-6">
                {totalJumlah}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {belumDikategorikanJumlah > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-warning-text)]/35 bg-[var(--color-tint-accent)] px-4 py-3.5 text-xs text-[var(--color-warning-text)] sm:px-6">
          <p className="flex items-start gap-2 font-semibold leading-5">
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{pesanBelumDikategorikan}</span>
          </p>
          <Link
            href={hrefFilterBelum}
            className="inline-flex min-h-11 shrink-0 items-center rounded-lg border border-[var(--color-warning-text)] bg-[var(--color-bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--color-warning-text)] transition-colors hover:bg-[var(--color-warning-bg)]"
          >
            Tampilkan yang belum dikategorikan
          </Link>
        </div>
      ) : (
        totalJumlah > 0 && (
          <div className="flex items-center gap-2 border-t border-[var(--color-success-text)]/30 bg-[var(--color-success-bg)] px-4 py-3 text-xs font-semibold text-[var(--color-success-text)] sm:px-6">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
            <span>
              Seluruh data pada rentang tahun penilaian aktif sudah memiliki
              kategori DTPS.
            </span>
          </div>
        )
      )}
    </section>
  );
}
