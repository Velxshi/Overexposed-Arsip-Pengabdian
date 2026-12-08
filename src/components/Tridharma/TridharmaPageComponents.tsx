import * as React from "react";
import Link from "next/link";
import {
  ChevronDown,
  Eye,
  ListFilter,
  Pencil,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import DaftarDosen from "@/components/Tridharma/DaftarDosen";
import SinkronButton from "@/components/Tridharma/SinkronButton";
export { PageSizeSelect } from "@/components/Tridharma/PageSizeSelect";

export type TridharmaSearchParams = Record<
  string,
  string | string[] | undefined
>;

export const SINTA_AUTHOR_PROFILE_URL =
  "https://sinta.kemdiktisaintek.go.id/authors/profile/";

export const tridharmaCardClass =
  "overflow-hidden rounded-xl bg-[var(--color-bg-surface)] shadow-[0_1px_2px_rgba(0,0,0,0.05)]";

export function firstParam(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export function toPositiveInt(v: string | undefined): number | undefined {
  const n = Number.parseInt(v ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export function buildTridharmaHref(
  basePath: string,
  sp: TridharmaSearchParams,
  filterKeys: readonly string[],
  page: number,
): string {
  const query = new URLSearchParams();
  for (const key of filterKeys) {
    const v = firstParam(sp[key])?.trim();
    if (v) query.set(key, v);
  }
  if (page > 1) query.set("page", String(page));
  const qs = query.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function hasActiveTridharmaFilter(
  sp: TridharmaSearchParams,
  keys: readonly string[],
): boolean {
  return keys.some((k) => Boolean(firstParam(sp[k])?.trim()));
}

export function formatTanggalWib(d: Date): string {
  return (
    d.toLocaleString("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }) + " WIB"
  );
}

/* ---------- Header Halaman Tridharma ---------- */

export interface TridharmaHeaderBadge {
  icon: React.ReactNode;
  label: string;
  valueText: string;
  iconClass?: string;
}

export interface TridharmaPageHeaderProps {
  title: string;
  subtitle?: string;
  basePath: string;
  showBackToOwnLink?: boolean;
  backToOwnLabel?: string;
  totalBadge?: TridharmaHeaderBadge;
  totalBadges?: TridharmaHeaderBadge[];
  createAction?: {
    href: string;
    label: string;
  };
}

export function TridharmaPageHeader({
  title,
  subtitle,
  basePath,
  showBackToOwnLink = false,
  backToOwnLabel = "Kembali ke data saya",
  totalBadge,
  totalBadges,
  createAction,
}: TridharmaPageHeaderProps) {
  const badges = totalBadges ?? (totalBadge ? [totalBadge] : []);

  return (
    <section
      className={cn(
        tridharmaCardClass,
        "flex flex-wrap items-center justify-between gap-4 p-6",
      )}
    >
      <div>
        <h1 className="font-heading text-[28px] font-bold leading-9 tracking-[-0.7px] text-[var(--color-text-ink)]">
          {title}
        </h1>
        {(subtitle || showBackToOwnLink) && (
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            {subtitle}
            {subtitle && showBackToOwnLink && " · "}
            {showBackToOwnLink && (
              <Link
                href={basePath}
                className="font-semibold text-[var(--color-primary-strong)] underline"
              >
                {backToOwnLabel}
              </Link>
            )}
          </p>
        )}
      </div>

      {(badges.length > 0 || createAction) && (
        <div className="flex flex-wrap items-center gap-5">
          {badges.map((badge) => (
            <div key={badge.label} className="flex items-center gap-3">
              <span
                className={cn(
                  "flex size-10 items-center justify-center rounded-lg",
                  badge.iconClass ??
                    "bg-[var(--color-tint-secondary)] text-[var(--color-primary-strong)]",
                )}
              >
                {badge.icon}
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase leading-[14px] tracking-[0.44px] text-[var(--color-text-secondary)]">
                  {badge.label}
                </p>
                <p className="text-base font-semibold leading-6 text-[var(--color-text-ink)]">
                  {badge.valueText}
                </p>
              </div>
            </div>
          ))}

          {createAction && (
            <Link
              href={createAction.href}
              className={cn(
                buttonVariants(),
                "h-auto gap-2 rounded-lg bg-[var(--color-primary-strong)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm hover:bg-[var(--color-primary)]",
              )}
            >
              <Plus className="size-3.5" aria-hidden />
              {createAction.label}
            </Link>
          )}
        </div>
      )}
    </section>
  );
}

/* ---------- Kartu Peringatan Belum Terhubung ke Dosen ---------- */

export function TridharmaUnlinkedSection({
  entityLabel,
  daftarDosen,
  basePath,
}: {
  entityLabel: string;
  daftarDosen: Array<{ id: number; nama: string | null; departemen: string | null }>;
  basePath: string;
}) {
  return (
    <>
      <section
        className={cn(
          tridharmaCardClass,
          "flex flex-wrap items-center justify-between gap-3 p-6 text-sm text-[var(--color-text-secondary)]",
        )}
      >
        <p>
          Akun ini belum terhubung ke data dosen, jadi {entityLabel} pribadi belum
          bisa ditampilkan.
        </p>
        <Link
          href="/profil"
          className="inline-flex min-h-10 shrink-0 items-center rounded-lg bg-[var(--color-tint-secondary)] px-4 text-xs font-semibold text-[var(--color-primary-strong)] transition-colors hover:bg-[var(--color-tint-sky)]"
        >
          Isi SINTA ID di Profil
        </Link>
      </section>

      <DaftarDosen
        dosen={daftarDosen}
        hrefBase={`${basePath}?dosen=`}
        desc={`${daftarDosen.length} dosen`}
      />
    </>
  );
}

/* ---------- Filter & Search Toolbar ---------- */

export interface TridharmaSelectFilter {
  name: string;
  /** Label pendek seperti "Tahun:" (mode pill) atau placeholder seperti "Semua Tahun" */
  label: string;
  allLabel: string;
  defaultValue: string;
  options: Array<{ value: string; label: string }>;
}

export interface TridharmaFilterBarProps {
  basePath: string;
  searchPlaceholder: string;
  searchAriaLabel: string;
  searchDefaultValue: string;
  hiddenInputs?: Record<string, string | number | undefined>;
  selectFilters: TridharmaSelectFilter[];
  bisaSinkron?: boolean;
  resetHref: string;
  summary?: {
    from: number;
    to: number;
    total: number;
    entityLabel: string;
    lastSyncedAt?: Date | null;
    showSyncInfo?: boolean;
    extraRight?: React.ReactNode;
  };
  className?: string;
}

export function TridharmaFilterBar({
  basePath,
  searchPlaceholder,
  searchAriaLabel,
  searchDefaultValue,
  hiddenInputs,
  selectFilters,
  bisaSinkron = false,
  resetHref,
  summary,
  className,
}: TridharmaFilterBarProps) {
  return (
    <div className={cn("p-4", className)}>
      <div className="flex flex-wrap items-start gap-3">
        <form
          method="get"
          action={basePath}
          className="flex min-w-0 flex-1 flex-wrap items-center gap-3"
        >
          {hiddenInputs &&
            Object.entries(hiddenInputs).map(([k, v]) =>
              v !== undefined ? (
                <input key={k} type="hidden" name={k} value={String(v)} />
              ) : null,
            )}

          <label className="flex min-h-11 min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-[#6f7387] bg-[var(--color-tint-primary)] pl-3.5 pr-3 focus-within:ring-2 focus-within:ring-[var(--color-primary-strong)]">
            <Search
              className="pointer-events-none size-[15px] shrink-0 text-[var(--color-text-secondary)]"
              aria-hidden
            />
            <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
              Cari:
            </span>
            <input
              type="search"
              name="q"
              defaultValue={searchDefaultValue}
              placeholder={searchPlaceholder}
              aria-label={searchAriaLabel}
              className="min-w-0 flex-1 self-stretch bg-transparent text-sm text-[var(--color-text-ink)] outline-none placeholder:text-[var(--color-text-muted)]"
            />
          </label>

          {selectFilters.map((f) => (
            <label
              key={f.name}
              className="relative flex min-h-11 items-center gap-2 rounded-lg border border-[#6f7387] bg-[var(--color-tint-primary)] pl-3 pr-8 text-sm focus-within:ring-2 focus-within:ring-[var(--color-primary-strong)]"
            >
              <ListFilter
                className="size-3.5 shrink-0 text-[var(--color-text-secondary)]"
                aria-hidden
              />
              <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                {f.label}
              </span>
              <select
                name={f.name}
                defaultValue={f.defaultValue}
                aria-label={f.label}
                className="min-w-0 max-w-[200px] cursor-pointer appearance-none self-stretch bg-transparent text-sm font-semibold text-[var(--color-text-ink)] outline-none"
              >
                <option value="">{f.allLabel}</option>
                {f.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 top-1/2 size-[10px] -translate-y-1/2 text-[var(--color-text-secondary)]"
                aria-hidden
              />
            </label>
          ))}

          <button
            type="submit"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--color-primary-strong)] px-4 text-xs font-semibold tracking-[0.24px] text-[var(--color-text-inverse)] hover:bg-[var(--color-primary)]"
          >
            <Search className="size-3.5" aria-hidden />
            Cari
          </button>

          <Link
            href={resetHref}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#6f7387] bg-[var(--color-tint-primary)] px-3.5 text-xs font-semibold tracking-[0.24px] text-[var(--color-text-secondary)] hover:bg-[var(--color-tint-secondary)]"
          >
            <RotateCcw className="size-3.5" aria-hidden />
            Reset
          </Link>
        </form>

        {bisaSinkron && <SinkronButton />}
      </div>

      {summary && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--color-tint-primary)] px-4 py-2.5 text-xs font-semibold leading-4 tracking-[0.24px] text-[var(--color-text-ink)]">
          <p>
            Menampilkan {summary.from} - {summary.to} dari {summary.total} data{" "}
            {summary.entityLabel}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            {summary.showSyncInfo && (
              <p className="font-normal text-[var(--color-text-secondary)]">
                Terakhir sinkronisasi:{" "}
                {summary.lastSyncedAt
                  ? formatTanggalWib(summary.lastSyncedAt)
                  : "belum pernah"}
              </p>
            )}
            {summary.extraRight}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Kartu Ringkasan Angka Horizontal ---------- */

export function TridharmaSummaryCard({
  label,
  value,
  icon,
  iconClass = "bg-[var(--color-tint-secondary)] text-[var(--color-primary-strong)]",
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  iconClass?: string;
}) {
  return (
    <div
      className={cn(
        tridharmaCardClass,
        "flex items-center justify-between gap-4 p-5",
      )}
    >
      <div>
        <p className="text-[11px] font-bold uppercase leading-[14px] tracking-[0.44px] text-[var(--color-text-secondary)]">
          {label}
        </p>
        <p className="mt-1 font-heading text-[32px] font-bold leading-10 text-[var(--color-text-ink)]">
          {value}
        </p>
      </div>
      <span
        className={cn(
          "flex size-12 items-center justify-center rounded-lg",
          iconClass,
        )}
      >
        {icon}
      </span>
    </div>
  );
}

/* ---------- Tombol Aksi Baris Tabel Tridharma (Lihat, Edit, Hapus) ---------- */

export function TridharmaRowActions({
  detailHref,
  detailLabel,
  editHref,
  editLabel,
  canUpdate,
  deleteSlot,
}: {
  detailHref?: string;
  detailLabel?: string;
  editHref?: string;
  editLabel?: string;
  canUpdate?: boolean;
  deleteSlot?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-end gap-1">
      {detailHref && (
        <Link
          href={detailHref}
          aria-label={detailLabel ?? "Lihat detail"}
          title="Lihat detail"
          className={cn(
            buttonVariants({ variant: "ghost", size: "icon" }),
            "size-11 text-[var(--color-primary-strong)] hover:bg-[var(--color-tint-secondary)]",
          )}
        >
          <Eye className="size-4.5" />
        </Link>
      )}

      {canUpdate && editHref && (
        <Link
          href={editHref}
          aria-label={editLabel ?? "Edit"}
          title="Edit"
          className={cn(
            buttonVariants({ variant: "ghost", size: "icon" }),
            "size-11 text-[var(--color-primary-strong)] hover:bg-[var(--color-tint-secondary)]",
          )}
        >
          <Pencil className="size-4" />
        </Link>
      )}

      {deleteSlot}
    </div>
  );
}
