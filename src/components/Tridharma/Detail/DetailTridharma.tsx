import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, FileText, Link2, Pencil, Users } from "lucide-react";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import HapusTridharmaButton from "@/components/Tridharma/HapusTridharmaButton";
import {
  buildTridharmaHref,
  SINTA_AUTHOR_PROFILE_URL,
  toPositiveInt,
  firstParam,
  tridharmaCardClass,
  type TridharmaSearchParams,
} from "@/components/Tridharma/TridharmaPageComponents";

/** Parameter halaman daftar yang dikembalikan lewat tombol Kembali. */
const PARAM_DAFTAR = [
  "q",
  "tahun",
  "sumber_artikel",
  "akreditasi",
  "skema",
  "status",
  "jenis",
  "kategori",
  "dosen",
  "pageSize",
] as const;

export function hrefKembali(basePath: string, sp: TridharmaSearchParams): string {
  return buildTridharmaHref(basePath, sp, PARAM_DAFTAR, toPositiveInt(firstParam(sp.page)) ?? 1);
}

/** Id di path harus bilangan bulat positif utuh, "12abc" ditolak. */
export function idDariPath(raw: string): number | null {
  return /^[1-9]\d{0,9}$/.test(raw) ? Number(raw) : null;
}

/** Isi link berasal dari crawl atau isian pengguna, jadi hanya http(s) yang dijadikan tautan. */
export function linkAman(url: string | null | undefined): string | null {
  return url && /^https?:\/\//i.test(url.trim()) ? url.trim() : null;
}

export function profilSinta(sintaId: string, view: string): string {
  return `${SINTA_AUTHOR_PROFILE_URL}${encodeURIComponent(sintaId)}?view=${view}`;
}

export type InfoDetail = {
  label: string;
  value: React.ReactNode;
  /** Memakai dua kolom. */
  lebar?: boolean;
};

export type OrangDetail = {
  nama: string;
  keterangan?: string;
  sintaHref?: string | null;
};

export type TautanDetail = { label: string; href: string };

const kosong = (v: React.ReactNode) => v === null || v === undefined || v === "";

export function DetailTridharma({
  kembaliHref,
  kembaliLabel,
  judul,
  label,
  sumber,
  info,
  orangJudul,
  orang,
  teksNama = [],
  tautan = [],
  aksi,
}: {
  kembaliHref: string;
  kembaliLabel: string;
  judul: string;
  /** Penanda singkat di atas judul, misalnya tahun atau jenis. */
  label: Array<string | null | undefined>;
  sumber: "sinta" | "manual";
  info: InfoDetail[];
  orangJudul: string;
  orang: OrangDetail[];
  /** Teks nama apa adanya (penulis, pemegang, inventor), tidak diurai (PRD 5.7). */
  teksNama?: Array<{ label: string; value: string | null }>;
  tautan?: TautanDetail[];
  /** Diisi hanya bila data milik pengguna. */
  aksi?: { id: number; editHref: string; endpoint: string; entityLabel: string };
}) {
  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href={kembaliHref}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--color-bg-surface)] px-4 text-sm font-semibold text-[var(--color-text-ink)] shadow-[0_1px_2px_rgba(0,0,0,0.05)] hover:bg-[var(--color-tint-primary)]"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {kembaliLabel}
        </Link>

        {aksi && (
          <div className="flex items-center gap-2">
            <Link
              href={aksi.editHref}
              className={cn(
                buttonVariants(),
                "h-11 gap-2 rounded-lg bg-[var(--color-primary-strong)] px-4 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm hover:bg-[var(--color-primary)]",
              )}
            >
              <Pencil className="size-3.5" aria-hidden />
              Ubah
            </Link>
            <div className="flex size-11 items-center justify-center rounded-lg bg-[var(--color-bg-surface)] shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
              <HapusTridharmaButton
                id={aksi.id}
                judul={judul}
                endpoint={aksi.endpoint}
                entityLabel={aksi.entityLabel}
                redirectTo={kembaliHref}
              />
            </div>
          </div>
        )}
      </div>

      <section className={cn(tridharmaCardClass, "p-6")}>
        <div className="flex flex-wrap items-center gap-2.5">
          {label.filter(Boolean).map((teks) => (
            <span
              key={teks}
              className="rounded-full bg-[var(--color-tint-secondary)] px-3 py-1 text-xs font-bold text-[var(--color-primary-strong)]"
            >
              {teks}
            </span>
          ))}
          <span className="rounded-full bg-[var(--color-tint-neutral)] px-3 py-1 text-xs font-bold text-[var(--color-text-ink)]">
            Sumber: {sumber === "sinta" ? "SINTA" : "Manual"}
          </span>
        </div>
        <h1 className="mt-4 break-words font-heading text-2xl font-bold leading-8 text-[var(--color-text-ink)]">
          {judul}
        </h1>
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <Kartu className="lg:col-span-7" ikon={<FileText className="size-4.5" aria-hidden />} judul="Informasi Utama">
          <dl className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-2">
            {info.map((item) => (
              <Butir key={item.label} {...item} />
            ))}
          </dl>
        </Kartu>

        <div className="flex min-w-0 flex-col gap-6 lg:col-span-5">
          <Kartu ikon={<Users className="size-4.5" aria-hidden />} judul={orangJudul}>
            <div className="flex flex-col gap-4 p-6">
              {teksNama.length > 0 && (
                <dl className="flex flex-col gap-4">
                  {teksNama.map((t) => (
                    <Butir key={t.label} label={t.label} value={t.value} />
                  ))}
                </dl>
              )}
              {teksNama.length > 0 && (
                <p className="text-xs font-semibold uppercase tracking-[0.5px] text-[var(--color-text-secondary)]">
                  Dosen tertaut
                </p>
              )}
              {orang.length === 0 ? (
                <p className="text-sm text-[var(--color-text-secondary)]">Belum ada.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {orang.map((o, i) => (
                    <li
                      key={`${o.nama}-${i}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--color-tint-primary)] px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="break-words text-sm font-semibold text-[var(--color-text-ink)]">{o.nama}</p>
                        {o.keterangan && (
                          <p className="text-xs text-[var(--color-text-secondary)]">{o.keterangan}</p>
                        )}
                      </div>
                      {o.sintaHref && (
                        <a
                          href={o.sintaHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Profil SINTA ${o.nama}`}
                          className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[var(--color-primary-strong)] underline"
                        >
                          Profil SINTA
                          <ExternalLink className="size-3.5" aria-hidden />
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Kartu>

          {tautan.length > 0 && (
            <Kartu ikon={<Link2 className="size-4.5" aria-hidden />} judul="Tautan Sumber">
              <div className="flex flex-col gap-3 p-6">
                {tautan.map((t) => (
                  <a
                    key={t.href}
                    href={t.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--color-primary-strong)] px-5 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm hover:bg-[var(--color-primary)]"
                  >
                    <ExternalLink className="size-4" aria-hidden />
                    {t.label}
                  </a>
                ))}
              </div>
            </Kartu>
          )}
        </div>
      </div>
    </div>
  );
}

function Kartu({
  ikon,
  judul,
  className,
  children,
}: {
  ikon: React.ReactNode;
  judul: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn(tridharmaCardClass, "min-w-0", className)}>
      <div className="flex items-center gap-2 bg-[var(--color-tint-primary)] px-6 py-4 text-[var(--color-primary-strong)]">
        {ikon}
        <h2 className="text-base font-bold text-[var(--color-text-ink)]">{judul}</h2>
      </div>
      {children}
    </section>
  );
}

function Butir({ label, value, lebar }: InfoDetail) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", lebar && "sm:col-span-2")}>
      <dt className="text-xs font-semibold uppercase tracking-[0.5px] text-[var(--color-text-secondary)]">{label}</dt>
      <dd className="break-words text-sm font-semibold leading-6 text-[var(--color-text-ink)]">
        {kosong(value) ? "-" : value}
      </dd>
    </div>
  );
}

export function DetailMemuat() {
  return (
    <div role="status" className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 p-6">
      <span className="sr-only">Memuat detail...</span>
      <div className="h-[120px] animate-pulse rounded-xl bg-[var(--color-bg-surface)] motion-reduce:animate-none" />
      <div className="h-[320px] animate-pulse rounded-xl bg-[var(--color-bg-surface)] motion-reduce:animate-none" />
    </div>
  );
}
