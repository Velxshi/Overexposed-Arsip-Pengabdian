import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Table2,
  XCircle,
} from "lucide-react";

import type { StatusValidasi } from "@/generated/prisma/client";
import { cn } from "@/lib/utils";
import { db } from "@/lib/db";
import {
  listArsipFromView,
  parseArsipListFilters,
  requireArsipViewer,
  type StatusRetensi,
} from "@/lib/arsip";
import { getArsipPermissions } from "@/lib/rbac";
import { buttonVariants } from "@/components/ui/button";
import DataTable, { type DataTableColumn } from "../DataTable";
import ExportExcelButton from "./exportexcelbutton";
import PrintButton from "./Printbutton";
import {
  ArsipFilterBar,
  ArsipListProvider,
  ArsipTableBusy,
} from "./ArsipListNavigation";
import DeleteArsipButton from "../DeleteArsipButton";

const BASE_PATH = "/arsip/daftar";
const PAGE_SIZE = 10;

const PARAM = {
  q: "search",
  kategori: "kategoriId",
  tahun: "tahun",
  retensi: "retensi",
  validasi: "validasi",
  page: "page",
  limit: "pageSize",
} as const;

const FILTER_KEYS = [
  PARAM.q,
  PARAM.kategori,
  PARAM.tahun,
  PARAM.retensi,
  PARAM.validasi,
] as const;

type SearchParams = Record<string, string | string[] | undefined>;
type ArsipItem = Awaited<ReturnType<typeof listArsipFromView>>["items"][number];

export type ArsipTableRow = {
  id: string;
  judul: string;
  kategori: string;
  noBerkas: string;
  tanggal: string;
  statusRetensi: StatusRetensi;
  statusValidasi: StatusValidasi;
};

type KategoriOption = { id: string; nama: string };

const RETENSI_STYLE: Record<
  StatusRetensi,
  { badge: string; dot: string; label: string }
> = {
  Aktif: {
    badge: "bg-[var(--color-success-bg)] text-[var(--color-success-text)]",
    dot: "bg-[var(--color-success-text)]",
    label: "Aktif",
  },
  Inaktif: {
    badge: "bg-[var(--color-warning-bg)] text-[var(--color-warning-text)]",
    dot: "bg-[var(--color-warning-text)]",
    label: "Inaktif",
  },
  Dimusnahkan: {
    badge: "bg-[var(--color-danger-bg)] text-[var(--color-danger-solid)]",
    dot: "bg-[var(--color-danger-solid)]",
    label: "Dimusnahkan",
  },
};

const VALIDASI_STYLE: Record<
  StatusValidasi,
  { badge: string; label: string; Icon: typeof Clock }
> = {
  Pending: {
    badge: "bg-[var(--color-warning-bg)] text-[var(--color-warning-text)]",
    label: "Menunggu",
    Icon: Clock,
  },
  Diterima: {
    badge: "bg-[var(--color-success-bg)] text-[var(--color-success-text)]",
    label: "Diterima",
    Icon: CheckCircle2,
  },
  Ditolak: {
    badge: "bg-[var(--color-danger-bg)] text-[var(--color-danger-solid)]",
    label: "Ditolak",
    Icon: XCircle,
  },
};

const defaultKategoriStyle = {
  badge: "bg-[var(--color-tint-primary)] text-[var(--color-text-ink)]",
  dot: "bg-[var(--color-text-secondary)]",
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

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

function toRow(a: ArsipItem): ArsipTableRow {
  return {
    id: String(a.id),
    judul: a.judul,
    kategori: a.kategori.nama,
    noBerkas: a.nomor_surat || a.nomor_arsip,
    tanggal: new Date(a.tanggal_arsip).toLocaleDateString("id-ID", {
      timeZone: "UTC",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }),
    statusRetensi: a.status_retensi,
    statusValidasi: a.status_validasi,
  };
}

async function getKategoriOptions(): Promise<KategoriOption[]> {
  const list = await db.kategori.findMany({
    orderBy: { nama: "asc" },
    select: { id: true, nama: true },
  });
  return list.map((k) => ({ id: String(k.id), nama: k.nama }));
}

async function getDaftarData(sp: SearchParams) {
  const auth = await requireArsipViewer();
  if (!auth.ok) redirect(auth.response.status === 401 ? "/login" : "/");
  const { canManageArsip } = getArsipPermissions(auth.session);

  const query = new URLSearchParams();
  for (const key of [...FILTER_KEYS, PARAM.page]) {
    const v = first(sp[key])?.trim();
    if (v) query.set(key, v);
  }
  query.set(PARAM.limit, String(PAGE_SIZE));

  const parsed = parseArsipListFilters(query);
  if (!parsed.ok) {
    return {
      rows: [] as ArsipTableRow[],
      total: 0,
      page: 1,
      totalPages: 1,
      canManageArsip,
    };
  }

  const { items, pagination } = await listArsipFromView(parsed.filters);
  return {
    rows: items.map(toRow),
    total: pagination.total,
    page: pagination.page,
    totalPages: pagination.totalPages,
    canManageArsip,
  };
}

function buildHref(
  sp: SearchParams,
  overrides: Partial<Record<(typeof FILTER_KEYS)[number] | "page", string>>,
) {
  const query = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const val =
      key in overrides
        ? overrides[key]?.trim()
        : first(sp[key])?.trim();
    if (val) query.set(key, val);
  }
  const nextPage = overrides.page ? Number(overrides.page) : 1;
  if (nextPage > 1) query.set(PARAM.page, String(nextPage));
  const qs = query.toString();
  return qs ? `${BASE_PATH}?${qs}` : BASE_PATH;
}

async function TambahArsipButton() {
  const auth = await requireArsipViewer();
  if (!auth.ok || !getArsipPermissions(auth.session).canManageArsip) {
    return null;
  }

  return (
    <Link
      href="/arsip/daftar/formulir"
      className={cn(
        buttonVariants(),
        "min-h-11 gap-2 rounded-xl bg-[var(--color-primary-strong)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm hover:bg-[var(--color-primary)]",
      )}
    >
      <Plus className="size-3.5" aria-hidden="true" />
      Tambah Arsip
    </Link>
  );
}

function PageHeader() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-5 sm:px-6">
      <h1 className="text-2xl font-bold leading-8 tracking-[-0.5px] text-[var(--color-text-ink)] sm:text-[28px] sm:leading-9">
        Daftar Arsip
      </h1>
      <Suspense fallback={null}>
        <TambahArsipButton />
      </Suspense>
    </div>
  );
}

function TabelArsip({
  rows,
  total,
  page,
  totalPages,
  sp,
  canManageArsip,
}: {
  rows: ArsipTableRow[];
  total: number;
  page: number;
  totalPages: number;
  sp: SearchParams;
  canManageArsip: boolean;
}) {
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = (page - 1) * PAGE_SIZE + rows.length;
  const hasFilter = FILTER_KEYS.some((key) => Boolean(first(sp[key])?.trim()));

  const columns: DataTableColumn<ArsipTableRow>[] = [
    {
      key: "judul",
      header: "Judul Arsip",
      headerClassName: "min-w-[240px]",
      cellClassName:
        "whitespace-normal py-4 pr-5 text-sm font-semibold leading-5 text-[var(--color-text-ink)]",
      render: (row) => row.judul,
    },
    {
      key: "kategori",
      header: "Kategori",
      render: (row) => {
        const style = kategoriStyle[row.kategori] ?? defaultKategoriStyle;
        return (
          <span
            className={cn(
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold leading-3.5 tracking-[0.3px]",
              style.badge,
            )}
          >
            <span className={cn("size-1.5 rounded-full", style.dot)} aria-hidden="true" />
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
      render: (row) => row.noBerkas,
    },
    {
      key: "tanggal",
      header: "Tanggal Arsip",
      headerClassName: "w-28 whitespace-normal",
      cellClassName:
        "text-xs font-semibold leading-4 tracking-[0.24px] text-[var(--color-text-ink)]",
      render: (row) => row.tanggal,
    },
    {
      key: "statusRetensi",
      header: "Status Retensi",
      render: (row) => {
        const st = RETENSI_STYLE[row.statusRetensi] ?? RETENSI_STYLE.Aktif;
        return (
          <span
            className={cn(
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold leading-3.5",
              st.badge,
            )}
          >
            <span className={cn("size-1.5 rounded-full", st.dot)} aria-hidden="true" />
            {st.label}
          </span>
        );
      },
    },
    {
      key: "statusValidasi",
      header: "Status Validasi",
      render: (row) => {
        const sv = VALIDASI_STYLE[row.statusValidasi] ?? VALIDASI_STYLE.Pending;
        const Icon = sv.Icon;
        return (
          <span
            className={cn(
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold leading-3.5",
              sv.badge,
            )}
          >
            <Icon className="size-3.5 shrink-0" aria-hidden="true" />
            {sv.label}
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
            href={`/arsip/${row.id}`}
            aria-label={`Lihat ${row.judul}`}
            className={cn(
              buttonVariants({ variant: "ghost", size: "icon" }),
              "size-9 text-[var(--color-primary-strong)] hover:bg-[var(--color-tint-secondary)] sm:size-8",
            )}
          >
            <Eye className="size-4" aria-hidden="true" />
          </Link>
          {canManageArsip && (
            <>
              <Link
                href={`/arsip/daftar/${row.id}/edit`}
                aria-label={`Ubah ${row.judul}`}
                className={cn(
                  buttonVariants({ variant: "ghost", size: "icon" }),
                  "size-9 text-[var(--color-primary-strong)] hover:bg-[var(--color-tint-secondary)] sm:size-8",
                )}
              >
                <Pencil className="size-4" aria-hidden="true" />
              </Link>
              <DeleteArsipButton id={row.id} judul={row.judul} />
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <DataTable
      minWidthClassName="min-w-[880px]"
      icon={<Table2 className="size-4 text-[var(--color-primary-strong)]" aria-hidden="true" />}
      title="Data Rekapitulasi Berkas Arsip"
      headerActions={
        <>
          <ExportExcelButton rows={rows} />
          <PrintButton rows={rows} page={page} total={total} />
        </>
      }
      columns={columns}
      data={rows}
      getRowKey={(row) => row.id}
      emptyState={
        hasFilter
          ? {
              icon: <Search className="size-6" aria-hidden="true" />,
              title: "Arsip tidak ditemukan",
              description:
                "Tidak ada berkas arsip yang cocok dengan kata kunci atau filter status yang dipilih.",
              action: (
                <Link
                  href={BASE_PATH}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--color-tint-primary)] px-4 py-2 text-xs font-semibold text-[var(--color-text-ink)] hover:bg-[var(--color-tint-secondary)]"
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  Reset Pencarian & Filter
                </Link>
              ),
            }
          : {
              title: "Belum ada berkas arsip di direktori",
              description: canManageArsip
                ? "Tambahkan berkas arsip pertama untuk mulai mencatat nomor surat dan jadwal retensi dokumen."
                : "Belum ada data arsip yang diinput oleh staf program studi.",
              action: canManageArsip ? (
                <Link
                  href="/arsip/daftar/formulir"
                  className={cn(
                    buttonVariants(),
                    "min-h-11 gap-2 rounded-lg bg-[var(--color-primary-strong)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm hover:bg-[var(--color-primary)]",
                  )}
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  Tambah Arsip Pertama
                </Link>
              ) : undefined,
            }
      }
      pagination={{
        page,
        totalPages,
        from,
        to,
        total,
        itemLabel: "arsip",
        buildHref: (p) => buildHref(sp, { page: String(p) }),
      }}
    />
  );
}

async function DaftarArsipContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const [data, kategori] = await Promise.all([
    getDaftarData(sp),
    getKategoriOptions(),
  ]);

  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 6 }, (_, i) => thisYear - i);
  const current = {
    search: (first(sp[PARAM.q]) ?? "").trim(),
    kategoriId: (first(sp[PARAM.kategori]) ?? "").trim(),
    tahun: (first(sp[PARAM.tahun]) ?? "").trim(),
    retensi: (first(sp[PARAM.retensi]) ?? "").trim(),
    validasi: (first(sp[PARAM.validasi]) ?? "").trim(),
  };

  return (
    <ArsipListProvider>
      <ArsipFilterBar current={current} kategori={kategori} years={years} />
      <ArsipTableBusy>
        <TabelArsip
          rows={data.rows}
          total={data.total}
          page={data.page}
          totalPages={data.totalPages}
          sp={sp}
          canManageArsip={data.canManageArsip}
        />
      </ArsipTableBusy>
    </ArsipListProvider>
  );
}

function DaftarArsipSkeleton() {
  return (
    <>
      <div className="h-28 animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
      <div className="h-130 animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
    </>
  );
}

export default function DaftarArsipPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <div className="flex flex-1 flex-col gap-4 pb-6 font-(family-name:--font-plus-jakarta)">
      <PageHeader />
      <div className="flex flex-col gap-6 px-4 sm:px-6">
        <Suspense fallback={<DaftarArsipSkeleton />}>
          <DaftarArsipContent searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
