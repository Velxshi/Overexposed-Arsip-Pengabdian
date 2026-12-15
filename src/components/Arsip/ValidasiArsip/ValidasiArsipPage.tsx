import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Eye,
  RotateCcw,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { db } from "@/lib/db";
import {
  ARSIP_DETAIL_SELECT,
  formatArsipDetail,
  parseArsipValidasiFilters,
  requireArsipValidator,
} from "@/lib/arsip";
import { buttonVariants } from "@/components/ui/button";
import DataTable, { type DataTableColumn } from "../DataTable";
import ValidasiArsipActions, {
  type StatusValidasiArsip,
} from "./ValidasiArsipActions";

/* ---------- Konfigurasi ---------- */

const BASE_PATH = "/arsip/validasi";
const PAGE_SIZE = 10;

const PARAM = {
  status: "status",
  q: "search",
  kategori: "kategoriId",
  tahun: "tahun",
  page: "page",
  limit: "pageSize",
} as const;

type SearchParams = Record<string, string | string[] | undefined>;

type ValidasiRow = {
  id: number;
  judul: string;
  kategori: string;
  nomorArsip: string;
  nomorSurat: string;
  noBerkas: string;
  penciptaUnit: string;
  linkBerkas: string;
  tanggal: string;
  statusValidasi: StatusValidasiArsip;
  catatanValidasi: string | null;
};

type KategoriOption = { id: string; nama: string };

type StatusCounts = Record<StatusValidasiArsip, number>;

/* ---------- Style badge (selaras dengan Daftar Arsip & Detail Arsip) ---------- */

const defaultKategoriStyle = {
  badge: "bg-[var(--color-tint-primary)] text-[var(--color-text-secondary)]",
  dot: "bg-[var(--color-text-muted)]",
};

const kategoriStyle: Record<string, { badge: string; dot: string }> = {
  Kemahasiswaan: {
    badge: "bg-[var(--color-tint-sky)] text-[var(--color-text-ink)]",
    dot: "bg-[var(--color-primary-strong)]",
  },
  Keuangan: {
    badge: "bg-[var(--color-tint-secondary)] text-[var(--color-primary-strong)]",
    dot: "bg-[var(--color-primary-strong)]",
  },
  Kurikulum: {
    badge: "bg-[var(--color-tint-secondary)] text-[var(--color-primary-strong)]",
    dot: "bg-[var(--color-primary-strong)]",
  },
  Kerjasama: {
    badge: "bg-[var(--color-tint-sky)] text-[var(--color-text-ink)]",
    dot: "bg-[var(--color-primary-strong)]",
  },
  "Sarana & Prasarana": defaultKategoriStyle,
};

const VALIDASI_BADGE: Record<
  StatusValidasiArsip,
  { bg: string; text: string; label: string; icon: typeof Clock }
> = {
  Pending: {
    bg: "bg-[var(--color-warning-bg)]",
    text: "text-[var(--color-warning-text)]",
    label: "Pending",
    icon: Clock,
  },
  Diterima: {
    bg: "bg-[var(--color-success-bg)]",
    text: "text-[var(--color-success-text)]",
    label: "Diterima",
    icon: CheckCircle2,
  },
  Ditolak: {
    bg: "bg-[var(--color-danger-bg)]",
    text: "text-[var(--color-danger-solid)]",
    label: "Ditolak",
    icon: XCircle,
  },
};

const STATUS_TABS: Array<{
  value: StatusValidasiArsip;
  label: string;
  icon: typeof Clock;
  activeBadge: string;
  inactiveBadge: string;
}> = [
  {
    value: "Pending",
    label: "Menunggu Validasi",
    icon: Clock,
    activeBadge: "bg-white/20 text-[var(--color-text-inverse)] dark:bg-[#091326]/20",
    inactiveBadge: "bg-[var(--color-warning-bg)] text-[var(--color-warning-text)]",
  },
  {
    value: "Diterima",
    label: "Diterima",
    icon: CheckCircle2,
    activeBadge: "bg-white/20 text-[var(--color-text-inverse)] dark:bg-[#091326]/20",
    inactiveBadge: "bg-[var(--color-success-bg)] text-[var(--color-success-text)]",
  },
  {
    value: "Ditolak",
    label: "Ditolak",
    icon: XCircle,
    activeBadge: "bg-white/20 text-[var(--color-text-inverse)] dark:bg-[#091326]/20",
    inactiveBadge: "bg-[var(--color-danger-bg)] text-[var(--color-danger-solid)]",
  },
];

/* ---------- Helper query & data ---------- */

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

function resolveActiveStatus(raw: string | undefined): StatusValidasiArsip {
  const lower = (raw ?? "").trim().toLowerCase();
  if (lower === "diterima") return "Diterima";
  if (lower === "ditolak") return "Ditolak";
  return "Pending";
}

function buildHref(
  sp: SearchParams,
  overrides: { status?: StatusValidasiArsip; page?: number; resetFilters?: boolean } = {},
) {
  const query = new URLSearchParams();
  const status = overrides.status ?? resolveActiveStatus(first(sp[PARAM.status]));
  if (status !== "Pending") {
    query.set(PARAM.status, status);
  }

  if (!overrides.resetFilters) {
    for (const key of [PARAM.q, PARAM.kategori, PARAM.tahun]) {
      const v = first(sp[key])?.trim();
      if (v) query.set(key, v);
    }
  }

  const page = overrides.page ?? 1;
  if (page > 1) {
    query.set(PARAM.page, String(page));
  }

  const qs = query.toString();
  return qs ? `${BASE_PATH}?${qs}` : BASE_PATH;
}

async function getKategoriOptions(): Promise<KategoriOption[]> {
  const list = await db.kategori.findMany({
    orderBy: { nama: "asc" },
    select: { id: true, nama: true },
  });
  return list.map((k) => ({ id: String(k.id), nama: k.nama }));
}

async function getStatusCounts(): Promise<StatusCounts> {
  const grouped = await db.arsip.groupBy({
    by: ["status_validasi"],
    _count: { _all: true },
  });

  const counts: StatusCounts = { Pending: 0, Diterima: 0, Ditolak: 0 };
  for (const g of grouped) {
    counts[g.status_validasi] = g._count._all;
  }
  return counts;
}

async function getValidasiData(sp: SearchParams) {
  const auth = await requireArsipValidator();
  if (!auth.ok) {
    redirect(auth.response.status === 401 ? "/login" : "/akses-ditolak");
  }

  const activeStatus = resolveActiveStatus(first(sp[PARAM.status]));

  const query = new URLSearchParams();
  query.set(PARAM.status, activeStatus);
  for (const key of [PARAM.q, PARAM.kategori, PARAM.tahun, PARAM.page]) {
    const v = first(sp[key])?.trim();
    if (v) query.set(key, v);
  }
  query.set(PARAM.limit, String(PAGE_SIZE));

  const parsed = parseArsipValidasiFilters(query);
  if (!parsed.ok) {
    const counts = await getStatusCounts().catch(() => ({
      Pending: 0,
      Diterima: 0,
      Ditolak: 0,
    }));
    return {
      activeStatus,
      rows: [] as ValidasiRow[],
      total: 0,
      page: 1,
      totalPages: 1,
      counts,
      error: parsed.message,
    };
  }

  try {
    const { filters, where } = parsed;
    const [rawRows, total, counts] = await Promise.all([
      db.arsip.findMany({
        where,
        orderBy: [{ tanggal_arsip: "desc" }, { id: "desc" }],
        skip: (filters.page - 1) * filters.pageSize,
        take: filters.pageSize,
        select: ARSIP_DETAIL_SELECT,
      }),
      db.arsip.count({ where }),
      getStatusCounts(),
    ]);

    const rows: ValidasiRow[] = rawRows.map((row) => {
      const detail = formatArsipDetail(row);
      return {
        id: detail.id,
        judul: detail.judul,
        kategori: detail.kategori.nama,
        nomorArsip: detail.nomor_arsip,
        nomorSurat: detail.nomor_surat,
        noBerkas: detail.nomor_surat || detail.nomor_arsip,
        penciptaUnit: detail.pencipta_unit || "-",
        linkBerkas: detail.link_berkas,
        tanggal: new Date(detail.tanggal_arsip).toLocaleDateString("id-ID", {
          timeZone: "UTC",
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        }),
        statusValidasi: detail.status_validasi,
        catatanValidasi: detail.catatan_validasi,
      };
    });

    return {
      activeStatus,
      rows,
      total,
      page: filters.page,
      totalPages: Math.max(1, Math.ceil(total / filters.pageSize)),
      counts,
      error: undefined as string | undefined,
    };
  } catch (error) {
    console.error("ValidasiArsipPage:", error);
    return {
      activeStatus,
      rows: [] as ValidasiRow[],
      total: 0,
      page: 1,
      totalPages: 1,
      counts: { Pending: 0, Diterima: 0, Ditolak: 0 } as StatusCounts,
      error: "Gagal memuat daftar validasi arsip. Silakan coba muat ulang halaman.",
    };
  }
}

/* ---------- Sub-komponen ---------- */

function PageHeader() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
      <div>
        <h1 className="text-[28px] font-bold leading-9 tracking-[-0.7px] text-[var(--color-text-ink)]">
          Validasi Arsip
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Tinjau dan tetapkan status validasi arsip program studi yang diajukan staf.
        </p>
      </div>
    </div>
  );
}

function StatusTabs({
  activeStatus,
  counts,
  sp,
}: {
  activeStatus: StatusValidasiArsip;
  counts: StatusCounts;
  sp: SearchParams;
}) {
  return (
    <nav
      aria-label="Filter status validasi"
      className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-2 shadow-[0_1px_1px_rgba(0,0,0,0.05)]"
    >
      {STATUS_TABS.map((tab) => {
        const Icon = tab.icon;
        const active = activeStatus === tab.value;
        return (
          <Link
            key={tab.value}
            href={buildHref(sp, { status: tab.value, page: 1 })}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-strong)]/40",
              active
                ? "bg-[var(--color-primary-strong)] text-[var(--color-text-inverse)] shadow-sm"
                : "text-[var(--color-text-secondary)] hover:bg-[var(--color-tint-primary)] hover:text-[var(--color-text-ink)]",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            <span>{tab.label}</span>
            <span
              className={cn(
                "inline-flex min-w-6 items-center justify-center rounded-full px-2 py-0.5 text-xs font-bold",
                active ? tab.activeBadge : tab.inactiveBadge,
              )}
            >
              {counts[tab.value]}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

const selectClass =
  "h-10 w-full cursor-pointer truncate appearance-none rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-tint-primary)] pl-3 pr-8 text-sm text-[var(--color-text-ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-strong)]/40";

function FilterBar({
  sp,
  activeStatus,
  kategori,
}: {
  sp: SearchParams;
  activeStatus: StatusValidasiArsip;
  kategori: KategoriOption[];
}) {
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 6 }, (_, i) => thisYear - i);

  return (
    <form
      method="get"
      action={BASE_PATH}
      className="rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-4 shadow-[0_1px_1px_rgba(0,0,0,0.05)]"
    >
      {activeStatus !== "Pending" && (
        <input type="hidden" name={PARAM.status} value={activeStatus} />
      )}
      <div className="grid grid-cols-12 items-center gap-x-3.75 gap-y-3">
        {/* Search */}
        <div className="relative col-span-12 md:col-span-5">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-3.75 -translate-y-1/2 text-[var(--color-text-muted)]"
            aria-hidden
          />
          <input
            type="search"
            name={PARAM.q}
            defaultValue={first(sp[PARAM.q]) ?? ""}
            placeholder="Cari judul arsip atau nomor berkas/surat..."
            aria-label="Cari arsip validasi"
            className="h-10 w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-tint-primary)] pl-10 pr-4 text-sm text-[var(--color-text-ink)] placeholder:text-[var(--color-text-muted)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-strong)]/40"
          />
        </div>

        {/* Kategori */}
        <div className="relative col-span-6 md:col-span-3">
          <select
            name={PARAM.kategori}
            defaultValue={first(sp[PARAM.kategori]) ?? ""}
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
            className="pointer-events-none absolute right-2.5 top-1/2 size-2.25 -translate-y-1/2 text-[var(--color-text-secondary)]"
            aria-hidden
          />
        </div>

        {/* Tahun */}
        <div className="relative col-span-6 md:col-span-2">
          <select
            name={PARAM.tahun}
            defaultValue={first(sp[PARAM.tahun]) ?? ""}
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
            aria-hidden
          />
        </div>

        {/* Aksi */}
        <div className="col-span-12 flex items-center gap-2 md:col-span-2">
          <Link
            href={buildHref(sp, { status: activeStatus, resetFilters: true })}
            className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-tint-primary)] px-3 text-xs font-semibold tracking-[0.24px] text-[var(--color-text-ink)] hover:bg-[var(--color-tint-secondary)]"
          >
            <RotateCcw className="size-3" aria-hidden />
            Reset
          </Link>
          <button
            type="submit"
            className="flex h-10 flex-1 items-center justify-center rounded-lg bg-[var(--color-primary-strong)] px-3 text-xs font-semibold tracking-[0.24px] text-[var(--color-text-inverse)] hover:bg-[var(--color-primary)]"
          >
            Terapkan
          </button>
        </div>
      </div>
    </form>
  );
}

function getTabEmptyState(activeStatus: StatusValidasiArsip) {
  if (activeStatus === "Pending") {
    return {
      icon: <CheckCircle2 className="size-6" aria-hidden />,
      title: "Tidak ada arsip menunggu validasi",
      description:
        "Seluruh berkas arsip yang diajukan staf sudah divalidasi.",
    };
  }
  if (activeStatus === "Diterima") {
    return {
      icon: <ShieldCheck className="size-6" aria-hidden />,
      title: "Belum ada arsip yang diterima",
      description:
        "Berkas arsip yang telah disetujui Kaprodi akan tampil pada tab ini.",
    };
  }
  return {
    icon: <XCircle className="size-6" aria-hidden />,
    title: "Belum ada arsip yang ditolak",
    description:
      "Berkas arsip yang ditolak beserta catatan perbaikannya akan tampil pada tab ini.",
  };
}

function TabelValidasi({
  activeStatus,
  rows,
  total,
  page,
  totalPages,
  sp,
  error,
}: {
  activeStatus: StatusValidasiArsip;
  rows: ValidasiRow[];
  total: number;
  page: number;
  totalPages: number;
  sp: SearchParams;
  error?: string;
}) {
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = (page - 1) * PAGE_SIZE + rows.length;
  const hasFilter = Boolean(
    first(sp[PARAM.q])?.trim() ||
      first(sp[PARAM.kategori])?.trim() ||
      first(sp[PARAM.tahun])?.trim(),
  );

  const tableTitle =
    activeStatus === "Pending"
      ? "Daftar Arsip Menunggu Validasi"
      : activeStatus === "Diterima"
        ? "Daftar Arsip Diterima"
        : "Daftar Arsip Ditolak";

  const columns: DataTableColumn<ValidasiRow>[] = [
    {
      key: "judul",
      header: "Judul Arsip",
      headerClassName: "w-96",
      cellClassName:
        "whitespace-normal py-5 pr-6 text-sm font-semibold leading-5 text-[var(--color-text-ink)]",
      render: (row) => (
        <div className="flex flex-col gap-1">
          <span>{row.judul}</span>
          <span className="text-xs font-normal leading-4 text-[var(--color-text-secondary)]">
            Pencipta: {row.penciptaUnit}
          </span>
          {row.statusValidasi === "Ditolak" && row.catatanValidasi && (
            <span className="line-clamp-2 text-xs font-medium leading-4 text-[var(--color-danger-solid)]">
              Catatan: {row.catatanValidasi}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "kategori",
      header: "Kategori",
      render: (row) => {
        const style = kategoriStyle[row.kategori] ?? defaultKategoriStyle;
        return (
          <span
            className={cn(
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold leading-3.5 tracking-[0.44px]",
              style.badge,
            )}
          >
            <span className={cn("size-1.5 rounded-full", style.dot)} />
            {row.kategori}
          </span>
        );
      },
    },
    {
      key: "noBerkas",
      header: "No. Berkas / Surat",
      cellClassName:
        "text-xs font-semibold uppercase leading-4 tracking-[0.24px] text-[var(--color-text-ink)]",
      render: (row) => (
        <div className="flex flex-col gap-0.5">
          <span>{row.noBerkas}</span>
          {row.nomorArsip !== row.noBerkas && (
            <span className="font-mono text-[11px] font-normal text-[var(--color-text-secondary)]">
              {row.nomorArsip}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "tanggal",
      header: "Tanggal Arsip",
      headerClassName: "w-27.5 whitespace-normal",
      cellClassName:
        "text-xs font-semibold leading-4 tracking-[0.24px] text-[var(--color-text-ink)]",
      render: (row) => row.tanggal,
    },
    {
      key: "status",
      header: "Status",
      headerClassName: "w-32",
      render: (row) => {
        const style = VALIDASI_BADGE[row.statusValidasi];
        const StatusIcon = style.icon;
        return (
          <span
            className={cn(
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold leading-3.5 tracking-[0.44px]",
              style.bg,
              style.text,
            )}
          >
            <StatusIcon className="size-3" aria-hidden />
            {style.label}
          </span>
        );
      },
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      headerClassName: "w-36",
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Link
            href={`/arsip/${row.id}?from=validasi`}
            aria-label={`Lihat detail ${row.judul}`}
            title="Lihat detail arsip"
            className={cn(
              buttonVariants({ variant: "ghost", size: "icon" }),
              "size-[27px] text-[var(--color-primary-strong)] hover:bg-[var(--color-tint-secondary)]",
            )}
          >
            <Eye className="size-4" aria-hidden />
          </Link>
          <ValidasiArsipActions
            id={row.id}
            judul={row.judul}
            nomorArsip={row.nomorArsip}
            nomorSurat={row.nomorSurat}
            linkBerkas={row.linkBerkas}
            statusSekarang={row.statusValidasi}
            catatanSekarang={row.catatanValidasi}
            variant="compact"
          />
        </div>
      ),
    },
  ];

  return (
    <DataTable
      icon={<ShieldCheck className="size-4 text-[var(--color-primary-strong)]" aria-hidden />}
      title={tableTitle}
      headerActions={
        <p className="text-xs font-semibold text-[var(--color-text-secondary)]">
          {total} arsip
        </p>
      }
      columns={columns}
      data={rows}
      getRowKey={(row) => row.id}
      error={error}
      emptyState={
        hasFilter
          ? {
              icon: <Search className="size-6" aria-hidden />,
              title: "Arsip tidak ditemukan",
              description:
                "Tidak ada berkas arsip yang cocok dengan kata kunci atau filter pada tab ini.",
              action: (
                <Link
                  href={buildHref(sp, {
                    status: activeStatus,
                    resetFilters: true,
                  })}
                  className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[var(--color-tint-primary)] px-4 py-2 text-xs font-semibold text-[var(--color-text-ink)] hover:bg-[var(--color-tint-secondary)]"
                >
                  <RotateCcw className="size-3.5" aria-hidden />
                  Reset Pencarian & Filter
                </Link>
              ),
            }
          : getTabEmptyState(activeStatus)
      }
      pagination={
        error
          ? undefined
          : {
              page,
              totalPages,
              from,
              to,
              total,
              itemLabel: "arsip",
              buildHref: (p) => buildHref(sp, { status: activeStatus, page: p }),
            }
      }
    />
  );
}

/* ---------- Bagian yang butuh data (async) ---------- */

async function ValidasiArsipContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const [data, kategori] = await Promise.all([
    getValidasiData(sp),
    getKategoriOptions(),
  ]);

  return (
    <>
      <StatusTabs
        activeStatus={data.activeStatus}
        counts={data.counts}
        sp={sp}
      />
      <FilterBar
        sp={sp}
        activeStatus={data.activeStatus}
        kategori={kategori}
      />
      <TabelValidasi
        activeStatus={data.activeStatus}
        rows={data.rows}
        total={data.total}
        page={data.page}
        totalPages={data.totalPages}
        sp={sp}
        error={data.error}
      />
    </>
  );
}

function ValidasiArsipSkeleton() {
  return (
    <>
      <div className="h-14 animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
      <div className="h-18 animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
      <div className="h-130 animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
    </>
  );
}

/* ---------- Halaman ---------- */

export default function ValidasiArsipPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <div className="flex flex-col gap-4 pb-6 font-(family-name:--font-plus-jakarta)">
      <PageHeader />
      <div className="flex flex-col gap-6 px-6">
        <Suspense fallback={<ValidasiArsipSkeleton />}>
          <ValidasiArsipContent searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
