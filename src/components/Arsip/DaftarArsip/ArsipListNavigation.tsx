"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Calendar, ChevronDown, Loader2, RotateCcw, Search } from "lucide-react";

import { cn } from "@/lib/utils";

const BASE_PATH = "/arsip/daftar";

const OPSI_RETENSI = [
  { value: "", label: "Semua Retensi" },
  { value: "Aktif", label: "Aktif" },
  { value: "Inaktif", label: "Inaktif" },
  { value: "Dimusnahkan", label: "Dimusnahkan" },
] as const;

const OPSI_VALIDASI = [
  { value: "", label: "Semua Validasi" },
  { value: "Pending", label: "Menunggu" },
  { value: "Diterima", label: "Diterima" },
  { value: "Ditolak", label: "Ditolak" },
] as const;

export type ArsipFilterState = {
  search: string;
  kategoriId: string;
  tahun: string;
  retensi: string;
  validasi: string;
};

export type KategoriFilterOption = { id: string; nama: string };

type Nav = {
  pending: boolean;
  navigate: (href: string) => void;
};

const NavContext = React.createContext<Nav | null>(null);

function useNav(): Nav {
  const ctx = React.useContext(NavContext);
  if (!ctx) throw new Error("Harus dipakai di dalam ArsipListProvider");
  return ctx;
}

function buildHref(current: ArsipFilterState, overrides: Partial<ArsipFilterState>) {
  const next = { ...current, ...overrides };
  const query = new URLSearchParams();
  if (next.search.trim()) query.set("search", next.search.trim());
  if (next.kategoriId) query.set("kategoriId", next.kategoriId);
  if (next.tahun) query.set("tahun", next.tahun);
  if (next.retensi) query.set("retensi", next.retensi);
  if (next.validasi) query.set("validasi", next.validasi);
  const qs = query.toString();
  return qs ? `${BASE_PATH}?${qs}` : BASE_PATH;
}

function isPlainLeftClick(e: React.MouseEvent) {
  return (
    e.button === 0 &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.shiftKey &&
    !e.altKey &&
    !e.defaultPrevented
  );
}

/**
 * Menyediakan status "sedang memuat" untuk daftar arsip. Setiap perubahan
 * filter atau halaman dijalankan lewat transisi sehingga tabel dapat
 * menampilkan indikator selama data baru diambil.
 */
export function ArsipListProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  const navigate = React.useCallback(
    (href: string) => {
      startTransition(() => {
        router.push(href);
      });
    },
    [router],
  );

  const value = React.useMemo(() => ({ pending, navigate }), [pending, navigate]);

  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

const selectClass =
  "min-h-11 w-full truncate appearance-none rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-tint-primary)] pl-3 pr-8 text-sm text-[var(--color-text-ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-strong)]/40";

function ChipLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  const { navigate } = useNav();
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      onClick={(e) => {
        if (!isPlainLeftClick(e)) return;
        e.preventDefault();
        navigate(href);
      }}
      className={cn(
        "inline-flex min-h-9 items-center rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
        active
          ? "border-[var(--color-primary-strong)] bg-[var(--color-primary-strong)] text-[var(--color-text-inverse)] shadow-xs"
          : "border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] text-[var(--color-text-ink)] hover:border-[var(--color-primary-strong)] hover:bg-[var(--color-tint-primary)]",
      )}
    >
      {children}
    </Link>
  );
}

export function ArsipFilterBar({
  current,
  kategori,
  years,
}: {
  current: ArsipFilterState;
  kategori: KategoriFilterOption[];
  years: number[];
}) {
  const { pending, navigate } = useNav();

  // Remount saat parameter URL berubah agar nilai awal input selalu mengikuti URL
  // (halaman daftar bisa dipakai ulang oleh Next.js untuk query yang berbeda).
  const formKey = JSON.stringify(current);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    navigate(
      buildHref(current, {
        search: String(fd.get("search") ?? ""),
        kategoriId: String(fd.get("kategoriId") ?? ""),
        tahun: String(fd.get("tahun") ?? ""),
      }),
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-4 shadow-[0_1px_2px_rgba(11,42,76,0.06)]">
      <form key={formKey} onSubmit={onSubmit} aria-busy={pending}>
        <div className="grid grid-cols-12 items-center gap-3">
          <div className="relative col-span-12 md:col-span-5">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--color-text-secondary)]"
              aria-hidden="true"
            />
            <input
              type="search"
              name="search"
              defaultValue={current.search}
              placeholder="Cari judul arsip atau nomor berkas/surat..."
              aria-label="Cari arsip"
              className="min-h-11 w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-tint-primary)] pl-10 pr-4 text-sm text-[var(--color-text-ink)] placeholder:text-[var(--color-text-muted)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-strong)]/40"
            />
          </div>

          <div className="relative col-span-6 md:col-span-3">
            <select
              name="kategoriId"
              defaultValue={current.kategoriId}
              aria-label="Filter kategori"
              className={selectClass}
            >
              <option value="">Semua Kategori</option>
              {kategori.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nama}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-[var(--color-text-secondary)]"
              aria-hidden="true"
            />
          </div>

          <div className="relative col-span-6 md:col-span-2">
            <select
              name="tahun"
              defaultValue={current.tahun}
              aria-label="Filter tahun"
              className={selectClass}
            >
              <option value="">Semua Tahun</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <Calendar
              className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[var(--color-text-secondary)]"
              aria-hidden="true"
            />
          </div>

          <div className="col-span-12 flex items-center gap-2 md:col-span-2">
            <Link
              href={BASE_PATH}
              onClick={(e) => {
                if (!isPlainLeftClick(e)) return;
                e.preventDefault();
                navigate(BASE_PATH);
              }}
              className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-tint-primary)] px-3 text-xs font-semibold tracking-[0.24px] text-[var(--color-text-ink)] hover:bg-[var(--color-tint-secondary)]"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Reset
            </Link>
            <button
              type="submit"
              disabled={pending}
              className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--color-primary-strong)] px-3 text-xs font-semibold tracking-[0.24px] text-[var(--color-text-inverse)] hover:bg-[var(--color-primary)] disabled:opacity-80"
            >
              {pending ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : null}
              Terapkan
            </button>
          </div>
        </div>
      </form>

      <div className="flex flex-col gap-2.5 border-t border-[var(--color-border-default)] pt-3 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter status retensi"
          className="flex flex-wrap items-center gap-1.5"
        >
          <span className="mr-1 text-xs font-bold text-[var(--color-text-secondary)]">Retensi:</span>
          {OPSI_RETENSI.map((opsi) => (
            <ChipLink
              key={opsi.label}
              href={buildHref(current, { retensi: opsi.value })}
              active={current.retensi.toLowerCase() === opsi.value.toLowerCase()}
            >
              {opsi.label}
            </ChipLink>
          ))}
        </div>

        <div
          role="group"
          aria-label="Filter status validasi"
          className="flex flex-wrap items-center gap-1.5"
        >
          <span className="mr-1 text-xs font-bold text-[var(--color-text-secondary)]">Validasi:</span>
          {OPSI_VALIDASI.map((opsi) => (
            <ChipLink
              key={opsi.label}
              href={buildHref(current, { validasi: opsi.value })}
              active={current.validasi.toLowerCase() === opsi.value.toLowerCase()}
            >
              {opsi.label}
            </ChipLink>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Pembungkus tabel: meredupkan isi dan menampilkan indikator saat data sedang
 * dimuat. Klik pada tautan paginasi/reset di dalam tabel juga dijalankan lewat
 * transisi yang sama.
 */
export function ArsipTableBusy({ children }: { children: React.ReactNode }) {
  const { pending, navigate } = useNav();
  const pathname = usePathname();

  function onClickCapture(e: React.MouseEvent<HTMLDivElement>) {
    if (!isPlainLeftClick(e)) return;
    const anchor = (e.target as HTMLElement).closest("a");
    if (!anchor || anchor.target === "_blank") return;
    const href = anchor.getAttribute("href");
    if (!href) return;

    let url: URL;
    try {
      url = new URL(href, window.location.origin);
    } catch {
      return;
    }
    if (url.origin !== window.location.origin) return;
    if (url.pathname !== BASE_PATH || pathname !== BASE_PATH) return;

    e.preventDefault();
    navigate(`${url.pathname}${url.search}`);
  }

  return (
    <div
      className="relative"
      aria-busy={pending}
      onClickCapture={onClickCapture}
    >
      <div
        className={cn(
          "transition-opacity duration-150 motion-reduce:transition-none",
          pending && "pointer-events-none opacity-50",
        )}
      >
        {children}
      </div>
      {pending && (
        <div
          role="status"
          className="absolute inset-x-0 top-24 flex items-center justify-center"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--color-primary-strong)] shadow-[0_2px_8px_rgba(11,42,76,0.15)]">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Memuat data arsip...
          </span>
        </div>
      )}
    </div>
  );
}
