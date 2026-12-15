import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  ClipboardCheck,
  FolderOpen,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { getSession } from "@/lib/session";
import { getTridharmaPermissions } from "@/lib/rbac";
import { resolveTridharmaScope } from "@/lib/tridharma-scope";
import { kategoriStatus, labelStatus } from "@/lib/hki-config";
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from "@/lib/kegiatan-config";
import {
  apiGetDaftarDosen,
  apiGetIprsList,
  apiGetOpsi,
  apiGetProfilDosen,
  hitungDisetujuiIprs,
  hitungGrafikPerTahun,
  type ApiIprsItem,
} from "@/lib/tridarma-api-client";
import DataTable, { type DataTableColumn } from "@/components/Arsip/DataTable";
import TridharmaTrendChart from "@/components/Tridharma/TridharmaTrendChart";
import DaftarDosen, { pilihanDosen } from "@/components/Tridharma/DaftarDosen";
import HapusTridharmaButton from "@/components/Tridharma/HapusTridharmaButton";
import { PageSizeSelect } from "@/components/Tridharma/PageSizeSelect";
import {
  buildTridharmaHref,
  firstParam,
  hasActiveTridharmaFilter,
  toPositiveInt,
  tridharmaCardClass,
  TridharmaFilterBar,
  TridharmaPageHeader,
  TridharmaRowActions,
  TridharmaUnlinkedSection,
  type TridharmaSearchParams,
} from "@/components/Tridharma/TridharmaPageComponents";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Data HKI | Sistem Informasi RPL",
};

const BASE_PATH = "/tridharma/hki";
const FORM_PATH = "/tridharma/hki/tambah";
const EDIT_PATH = "/tridharma/hki/edit";
const FILTER_KEYS = ["q", "tahun", "status", "jenis", "dosen", "pageSize"] as const;
const ACTIVE_FILTER_KEYS = ["q", "tahun", "status", "jenis"] as const;

const STATUS_CLASS = {
  disetujui: "bg-[var(--color-success-bg)] text-[var(--color-success-text)]",
  proses: "bg-[var(--color-warning-bg)] text-[var(--color-warning-text)]",
  lain: "bg-[var(--color-tint-neutral)] text-[var(--color-text-secondary)]",
} as const;

function StatusBadge({ status }: { status: string | null }) {
  if (!status) {
    return <span className="text-xs text-[var(--color-text-muted)]">-</span>;
  }
  return (
    <span
      className={cn(
        "inline-block whitespace-nowrap rounded-md px-2.5 py-0.5 text-[11px] font-semibold leading-4",
        STATUS_CLASS[kategoriStatus(status)],
      )}
    >
      {labelStatus(status)}
    </span>
  );
}

function TipeBadge({ jenis }: { jenis: string | null }) {
  if (!jenis) {
    return <span className="text-xs text-[var(--color-text-muted)]">-</span>;
  }
  return (
    <span className="inline-block whitespace-nowrap rounded-md bg-[var(--color-tint-sky)] px-2.5 py-0.5 text-[11px] font-semibold leading-4 text-[var(--color-primary-strong)]">
      {jenis}
    </span>
  );
}

function getHkiColumns(
  startNo: number,
  detailHref: (id: number) => string,
): DataTableColumn<ApiIprsItem>[] {
  return [
    {
      key: "no",
      header: "No",
      headerClassName: "w-14",
      cellClassName: "text-xs font-semibold text-[var(--color-text-ink)]",
      render: (_, i) => startNo + i,
    },
    {
      key: "judul",
      header: "Judul HKI",
      cellClassName:
        "whitespace-normal py-5 pr-6 text-sm font-semibold leading-5 text-[var(--color-text-ink)]",
      render: (r) => (
        <>
          {r.judul}
          <span className="line-clamp-2 text-xs font-normal leading-4 tracking-[0.24px] text-[var(--color-text-secondary)]">
            Inventor: {r.inventor || "-"}
          </span>
        </>
      ),
    },
    {
      key: "tahun",
      header: "Tahun",
      headerClassName: "w-[90px]",
      cellClassName:
        "text-xs font-semibold tracking-[0.24px] text-[var(--color-text-ink)]",
      render: (r) => r.tahun ?? "-",
    },
    {
      key: "status",
      header: "Status",
      headerClassName: "w-[130px]",
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: "jenis",
      header: "Tipe",
      headerClassName: "w-[140px]",
      render: (r) => <TipeBadge jenis={r.jenis} />,
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      headerClassName: "w-[130px]",
      render: (r) => {
        return (
          <TridharmaRowActions
            detailHref={detailHref(r.id)}
            detailLabel={`Lihat detail HKI: ${r.judul}`}
            canUpdate={r.bisa_diubah}
            editHref={`${EDIT_PATH}?id=${r.id}`}
            editLabel={`Edit HKI: ${r.judul}`}
            deleteSlot={
              r.bisa_diubah ? (
                <HapusTridharmaButton
                  id={r.id}
                  judul={r.judul}
                  entityLabel="HKI"
                  endpoint="/api/tridarma/iprs"
                />
              ) : null
            }
          />
        );
      },
    },
  ];
}

async function HkiContent({
  searchParams,
}: {
  searchParams: Promise<TridharmaSearchParams>;
}) {
  const sp = await searchParams;
  const session = await getSession();

  const {
    personal,
    dosenParam,
    dosenId,
    belumTerhubung,
    milikSendiri,
    perluPilih,
  } = resolveTridharmaScope(session, firstParam(sp.dosen));
  const perms = getTridharmaPermissions(session);
  const bisaSinkron = personal && milikSendiri;

  const page = toPositiveInt(firstParam(sp.page)) ?? 1;
  // Filter dan halaman daftar ikut dibawa, supaya tombol Kembali di detail tidak kehilangan posisi.
  const detailHref = (id: number) =>
    buildTridharmaHref(`${BASE_PATH}/${id}`, sp, FILTER_KEYS, page);
  const pageSize =
    PAGE_SIZES.find((s) => s === toPositiveInt(firstParam(sp.pageSize))) ??
    DEFAULT_PAGE_SIZE;

  const [daftarSemua, listRes, scopeRes, opsiRes, dosenProfil] =
    await Promise.all([
      apiGetDaftarDosen(),
      belumTerhubung
        ? Promise.resolve(null)
        : perluPilih
          ? apiGetIprsList({ page: 1, pageSize: DEFAULT_PAGE_SIZE })
          : apiGetIprsList({
              q: firstParam(sp.q)?.trim().slice(0, 100) || undefined,
              tahun: toPositiveInt(firstParam(sp.tahun)),
              jenis: firstParam(sp.jenis)?.trim().slice(0, 100) || undefined,
              status: firstParam(sp.status)?.trim().slice(0, 100) || undefined,
              dosen_id: dosenId,
              page,
              pageSize,
            }),
      belumTerhubung
        ? Promise.resolve(null)
        : apiGetIprsList({
            dosen_id: perluPilih ? undefined : dosenId,
            page: 1,
            pageSize: 50,
          }),
      apiGetOpsi({
        untuk: "iprs",
        dosen_id: dosenId,
        skip: belumTerhubung || perluPilih,
      }),
      dosenId !== undefined
        ? apiGetProfilDosen(dosenId)
        : Promise.resolve(null),
    ]);

  const daftarDosen = pilihanDosen(daftarSemua, dosenId, session?.dosen_id);

  const rows = listRes?.items ?? [];
  const total = listRes?.pagination.total ?? 0;
  const totalScope = scopeRes?.pagination.total ?? total;
  const totalDisetujui = hitungDisetujuiIprs(scopeRes?.items ?? []);
  const grafik = hitungGrafikPerTahun(scopeRes?.items ?? []);

  const effPageSize = perluPilih ? DEFAULT_PAGE_SIZE : pageSize;
  const totalPages = Math.max(1, Math.ceil(total / effPageSize));
  const from = total === 0 ? 0 : (page - 1) * effPageSize + 1;
  const to = (page - 1) * effPageSize + rows.length;
  const hasFilter = hasActiveTridharmaFilter(sp, ACTIVE_FILTER_KEYS);
  const resetHref =
    dosenParam !== undefined ? `${BASE_PATH}?dosen=${dosenParam}` : BASE_PATH;

  return (
    <>
      <TridharmaPageHeader
        title="Data HKI"
        subtitle={
          !perluPilih && !milikSendiri
            ? (dosenProfil?.nama ?? "HKI dosen")
            : undefined
        }
        basePath={BASE_PATH}
        showBackToOwnLink={
          personal && dosenParam !== undefined && !milikSendiri
        }
        backToOwnLabel="Kembali ke HKI saya"
        totalBadges={
          listRes
            ? [
                {
                  icon: <FolderOpen className="size-5" aria-hidden />,
                  label: "Total HKI",
                  valueText: `${totalScope} HKI`,
                },
                {
                  icon: <BadgeCheck className="size-5" aria-hidden />,
                  label: "Telah Disetujui",
                  valueText: `${totalDisetujui} HKI`,
                  iconClass:
                    "bg-[var(--color-success-bg)] text-[var(--color-success-text)]",
                },
              ]
            : undefined
        }
        createAction={
          perms.canCreate && milikSendiri
            ? { href: FORM_PATH, label: "Tambah HKI" }
            : undefined
        }
      />

      {perluPilih ? (
        <>
          <section className={cn(tridharmaCardClass, "p-4")}>
            <h2 className="mb-2 text-center text-sm font-semibold text-[var(--color-text-secondary)]">
              Jumlah HKI per tahun (seluruh dosen)
            </h2>
            <TridharmaTrendChart data={grafik} label="HKI" />
          </section>

          <DaftarDosen
            dosen={daftarDosen}
            idSaya={session?.dosen_id}
            idAktif={dosenId}
            hrefBase={`${BASE_PATH}?dosen=`}
            desc={`${daftarDosen.length} dosen`}
          />

          <DataTable
            minWidthClassName="min-w-[820px]"
            icon={
              <ClipboardCheck
                className="size-4 text-[var(--color-primary-strong)]"
                aria-hidden
              />
            }
            title="HKI Terbaru"
            headerActions={
              <p className="text-[13px] leading-[18px] text-[var(--color-text-secondary)]">
                {DEFAULT_PAGE_SIZE} terbaru dari {totalScope} HKI
              </p>
            }
            columns={getHkiColumns(1, detailHref)}
            data={rows}
            getRowKey={(r) => r.id}
            emptyState={{
              icon: <ClipboardCheck className="size-6" aria-hidden />,
              title: "Belum ada data HKI tercatat",
              description:
                "Data Kekayaan Intelektual (HKI) dari seluruh dosen Program Studi RPL akan tampil di sini.",
            }}
          />
        </>
      ) : belumTerhubung || !listRes ? (
        <TridharmaUnlinkedSection
          entityLabel="HKI"
          daftarDosen={daftarDosen}
          basePath={BASE_PATH}
        />
      ) : (
        <>
          <section className={cn(tridharmaCardClass, "p-4")}>
            <h2 className="mb-2 text-center text-sm font-semibold text-[var(--color-text-secondary)]">
              Jumlah HKI per tahun
            </h2>
            <TridharmaTrendChart data={grafik} label="HKI" />
          </section>

          <DaftarDosen
            dosen={daftarDosen}
            idSaya={session?.dosen_id}
            idAktif={dosenId}
            hrefBase={`${BASE_PATH}?dosen=`}
            desc={`${daftarDosen.length} dosen`}
          />

          <DataTable
            minWidthClassName="min-w-[820px]"
            topContent={
              <TridharmaFilterBar
                basePath={BASE_PATH}
                searchPlaceholder="Cari judul HKI..."
                searchAriaLabel="Cari HKI"
                searchDefaultValue={firstParam(sp.q) ?? ""}
                hiddenInputs={{ dosen: dosenParam, pageSize }}
                selectFilters={[
                  {
                    name: "tahun",
                    label: "Tahun:",
                    allLabel: "Semua",
                    defaultValue: firstParam(sp.tahun) ?? "",
                    options: opsiRes.tahun ?? [],
                  },
                  {
                    name: "status",
                    label: "Status:",
                    allLabel: "Semua Status",
                    defaultValue: firstParam(sp.status) ?? "",
                    options: (opsiRes.status ?? []).map((s) => ({
                      value: s.value,
                      label: labelStatus(s.label),
                    })),
                  },
                  {
                    name: "jenis",
                    label: "Tipe:",
                    allLabel: "Semua Tipe",
                    defaultValue: firstParam(sp.jenis) ?? "",
                    options: opsiRes.jenis ?? [],
                  },
                ]}
                bisaSinkron={bisaSinkron}
                resetHref={resetHref}
              />
            }
            columns={getHkiColumns(
              (page - 1) * pageSize + 1,
              detailHref,
            )}
            data={rows}
            getRowKey={(r) => r.id}
            emptyState={
              hasFilter
                ? {
                    icon: <Search className="size-6" aria-hidden />,
                    title: "HKI tidak ditemukan",
                    description:
                      "Tidak ada data HKI yang cocok dengan kata kunci atau filter yang dipilih.",
                    action: (
                      <Link
                        href={resetHref}
                        className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[var(--color-tint-primary)] px-4 py-2 text-xs font-semibold text-[var(--color-text-ink)] hover:bg-[var(--color-tint-secondary)]"
                      >
                        <RotateCcw className="size-3.5" aria-hidden />
                        Reset Pencarian & Filter
                      </Link>
                    ),
                  }
                : {
                    icon: <ClipboardCheck className="size-6" aria-hidden />,
                    title: "Belum ada data HKI tercatat",
                    description:
                      perms.canCreate && milikSendiri
                        ? "Tarik data otomatis dari SINTA atau tambahkan HKI manual pertama Anda."
                        : "Belum ada data HKI yang tercatat untuk dosen ini.",
                    action:
                      perms.canCreate && milikSendiri ? (
                        <Link
                          href={FORM_PATH}
                          className={cn(
                            buttonVariants(),
                            "h-auto min-h-[40px] gap-2 rounded-lg bg-[var(--color-primary-strong)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm hover:bg-[var(--color-primary)]",
                          )}
                        >
                          <Plus className="size-3.5" aria-hidden />
                          Tambah HKI Pertama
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
              itemLabel: "HKI",
              extraLeft: (
                <label className="flex items-center gap-2">
                  Baris per halaman:
                  <PageSizeSelect value={pageSize} />
                </label>
              ),
              buildHref: (p) => buildTridharmaHref(BASE_PATH, sp, FILTER_KEYS, p),
            }}
          />
        </>
      )}
    </>
  );
}

function HkiSkeleton() {
  return (
    <>
      <div className="h-[100px] animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
      <div className="h-[240px] animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
      <div className="h-[100px] animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
      <div className="h-[400px] animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
    </>
  );
}

export default function HkiPage({
  searchParams,
}: {
  searchParams: Promise<TridharmaSearchParams>;
}) {
  return (
    <div className="flex flex-col gap-4 pb-6">
      <div className="flex flex-col gap-6 px-6 pt-4">
        <Suspense fallback={<HkiSkeleton />}>
          <HkiContent searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
