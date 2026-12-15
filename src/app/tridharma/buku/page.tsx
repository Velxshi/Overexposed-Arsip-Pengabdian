import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { BookOpen, FolderOpen, Plus, RotateCcw, Search } from "lucide-react";

import { cn } from "@/lib/utils";
import { getSession } from "@/lib/session";
import { getTridharmaPermissions } from "@/lib/rbac";
import { resolveTridharmaScope } from "@/lib/tridharma-scope";
import { labelJenis } from "@/lib/buku-config";
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from "@/lib/kegiatan-config";
import {
  apiGetBukuList,
  apiGetDaftarDosen,
  apiGetOpsi,
  apiGetProfilDosen,
  hitungGrafikPerTahun,
  type ApiBukuItem,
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
  title: "Data Buku | Sistem Informasi RPL",
};

const BASE_PATH = "/tridharma/buku";
const FORM_PATH = "/tridharma/buku/tambah";
const EDIT_PATH = "/tridharma/buku/edit";
const FILTER_KEYS = ["q", "tahun", "kategori", "dosen", "pageSize"] as const;
const ACTIVE_FILTER_KEYS = ["q", "tahun", "kategori"] as const;

function JenisBadge({ jenis }: { jenis: string | null }) {
  if (!jenis?.trim()) {
    return <span className="text-xs text-[var(--color-text-muted)]">-</span>;
  }
  return (
    <span className="inline-block whitespace-nowrap rounded-md bg-[var(--color-tint-sky)] px-2.5 py-0.5 text-[11px] font-semibold leading-4 text-[var(--color-primary-strong)]">
      {labelJenis(jenis)}
    </span>
  );
}

function getBukuColumns(
  startNo: number,
  detailHref: (id: number) => string,
): DataTableColumn<ApiBukuItem>[] {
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
      header: "Judul Buku",
      cellClassName:
        "whitespace-normal py-5 pr-6 text-sm font-semibold leading-5 text-[var(--color-text-ink)]",
      render: (r) => (
        <>
          {r.judul}
          <span className="line-clamp-2 text-xs font-normal leading-4 tracking-[0.24px] text-[var(--color-text-secondary)]">
            Penulis: {r.penulis || "-"}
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
      key: "kategori",
      header: "Jenis",
      headerClassName: "w-[160px]",
      render: (r) => <JenisBadge jenis={r.kategori} />,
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
            detailLabel={`Lihat detail buku: ${r.judul}`}
            canUpdate={r.bisa_diubah}
            editHref={`${EDIT_PATH}?id=${r.id}`}
            editLabel={`Edit buku: ${r.judul}`}
            deleteSlot={
              r.bisa_diubah ? (
                <HapusTridharmaButton
                  id={r.id}
                  judul={r.judul}
                  entityLabel="buku"
                  endpoint="/api/tridarma/buku"
                />
              ) : null
            }
          />
        );
      },
    },
  ];
}

async function BukuContent({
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
          ? apiGetBukuList({ page: 1, pageSize: DEFAULT_PAGE_SIZE })
          : apiGetBukuList({
              q: firstParam(sp.q)?.trim().slice(0, 100) || undefined,
              tahun: toPositiveInt(firstParam(sp.tahun)),
              kategori:
                firstParam(sp.kategori)?.trim().slice(0, 100) || undefined,
              dosen_id: dosenId,
              page,
              pageSize,
            }),
      belumTerhubung
        ? Promise.resolve(null)
        : apiGetBukuList({
            dosen_id: perluPilih ? undefined : dosenId,
            page: 1,
            pageSize: 50,
          }),
      apiGetOpsi({
        untuk: "buku",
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
        title="Data Buku"
        subtitle={
          !perluPilih && !milikSendiri
            ? (dosenProfil?.nama ?? "Buku dosen")
            : undefined
        }
        basePath={BASE_PATH}
        showBackToOwnLink={
          personal && dosenParam !== undefined && !milikSendiri
        }
        backToOwnLabel="Kembali ke buku saya"
        totalBadge={
          listRes
            ? {
                icon: <FolderOpen className="size-5" aria-hidden />,
                label: "Total Buku",
                valueText: `${totalScope} Buku`,
              }
            : undefined
        }
        createAction={
          perms.canCreate && milikSendiri
            ? { href: FORM_PATH, label: "Tambah Buku" }
            : undefined
        }
      />

      {perluPilih ? (
        <>
          <section className={cn(tridharmaCardClass, "p-4")}>
            <h2 className="mb-2 text-center text-sm font-semibold text-[var(--color-text-secondary)]">
              Jumlah buku per tahun (seluruh dosen)
            </h2>
            <TridharmaTrendChart data={grafik} label="buku" />
          </section>

          <DaftarDosen
            dosen={daftarDosen}
            idSaya={session?.dosen_id}
            idAktif={dosenId}
            hrefBase={`${BASE_PATH}?dosen=`}
            desc={`${daftarDosen.length} dosen`}
          />

          <DataTable
            minWidthClassName="min-w-[720px]"
            icon={
              <BookOpen
                className="size-4 text-[var(--color-primary-strong)]"
                aria-hidden
              />
            }
            title="Buku Terbaru"
            headerActions={
              <p className="text-[13px] leading-[18px] text-[var(--color-text-secondary)]">
                {DEFAULT_PAGE_SIZE} terbaru dari {totalScope} buku
              </p>
            }
            columns={getBukuColumns(1, detailHref)}
            data={rows}
            getRowKey={(r) => r.id}
            emptyState={{
              icon: <BookOpen className="size-6" aria-hidden />,
              title: "Belum ada data buku tercatat",
              description:
                "Karya buku ajar, monograf, dan referensi dari seluruh dosen Program Studi RPL akan tampil di sini.",
            }}
          />
        </>
      ) : belumTerhubung || !listRes ? (
        <TridharmaUnlinkedSection
          entityLabel="buku"
          daftarDosen={daftarDosen}
          basePath={BASE_PATH}
        />
      ) : (
        <>
          <section className={cn(tridharmaCardClass, "p-4")}>
            <h2 className="mb-2 text-center text-sm font-semibold text-[var(--color-text-secondary)]">
              Jumlah buku per tahun
            </h2>
            <TridharmaTrendChart data={grafik} label="buku" />
          </section>

          <DaftarDosen
            dosen={daftarDosen}
            idSaya={session?.dosen_id}
            idAktif={dosenId}
            hrefBase={`${BASE_PATH}?dosen=`}
            desc={`${daftarDosen.length} dosen`}
          />

          <DataTable
            minWidthClassName="min-w-[720px]"
            topContent={
              <TridharmaFilterBar
                basePath={BASE_PATH}
                searchPlaceholder="Cari judul buku..."
                searchAriaLabel="Cari buku"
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
                    name: "kategori",
                    label: "Jenis:",
                    allLabel: "Semua Jenis",
                    defaultValue: firstParam(sp.kategori) ?? "",
                    options: (opsiRes.kategori ?? []).map((k) => ({
                      value: k.value,
                      label: labelJenis(k.label),
                    })),
                  },
                ]}
                bisaSinkron={bisaSinkron}
                resetHref={resetHref}
              />
            }
            columns={getBukuColumns(
              (page - 1) * pageSize + 1,
              detailHref,
            )}
            data={rows}
            getRowKey={(r) => r.id}
            emptyState={
              hasFilter
                ? {
                    icon: <Search className="size-6" aria-hidden />,
                    title: "Buku tidak ditemukan",
                    description:
                      "Tidak ada data buku yang cocok dengan kata kunci atau filter yang dipilih.",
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
                    icon: <BookOpen className="size-6" aria-hidden />,
                    title: "Belum ada karya buku tercatat",
                    description:
                      perms.canCreate && milikSendiri
                        ? "Tarik data otomatis dari SINTA atau tambahkan karya buku manual pertama Anda."
                        : "Belum ada data buku yang tercatat untuk dosen ini.",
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
                          Tambah Buku Pertama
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
              itemLabel: "buku",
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

function BukuSkeleton() {
  return (
    <>
      <div className="h-[100px] animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
      <div className="h-[240px] animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
      <div className="h-[100px] animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
      <div className="h-[400px] animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
    </>
  );
}

export default function BukuPage({
  searchParams,
}: {
  searchParams: Promise<TridharmaSearchParams>;
}) {
  return (
    <div className="flex flex-col gap-4 pb-6">
      <div className="flex flex-col gap-6 px-6 pt-4">
        <Suspense fallback={<BukuSkeleton />}>
          <BukuContent searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
