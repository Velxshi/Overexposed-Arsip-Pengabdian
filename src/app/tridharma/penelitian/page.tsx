import { Suspense } from "react";
import Link from "next/link";
import { BookOpen, Plus, RotateCcw, Search } from "lucide-react";

import { cn } from "@/lib/utils";
import { getSession } from "@/lib/session";
import { getTridharmaPermissions } from "@/lib/rbac";
import { resolveTridharmaScope } from "@/lib/tridharma-scope";
import {
  apiGetDaftarDosen,
  apiGetKegiatanList,
  apiGetOpsi,
  apiGetProfilDosen,
  formatRupiah,
  hitungGrafikPerTahun,
  TRIDARMA_PAGE_SIZE,
  type ApiKegiatanItem,
} from "@/lib/tridarma-api-client";
import DataTable, { type DataTableColumn } from "@/components/Arsip/DataTable";
import TridharmaTrendChart from "@/components/Tridharma/TridharmaTrendChart";
import DaftarDosen, { pilihanDosen } from "@/components/Tridharma/DaftarDosen";
import HapusTridharmaButton from "@/components/Tridharma/HapusTridharmaButton";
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

const BASE_PATH = "/tridharma/penelitian";
const FORM_PATH = "/tridharma/penelitian/formulir";
const FILTER_KEYS = ["q", "tahun", "skema", "dosen"] as const;
const ACTIVE_FILTER_KEYS = ["q", "tahun", "skema"] as const;

function getPenelitianColumns(
  startNo: number,
  detailHref: (id: number) => string,
): DataTableColumn<ApiKegiatanItem>[] {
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
      header: "Judul Penelitian",
      cellClassName:
        "whitespace-normal py-5 pr-6 text-sm font-semibold leading-5 text-[var(--color-text-ink)]",
      render: (r) => {
        const ketua = r.peserta.find((p) => p.peran === "ketua")?.nama ?? null;
        return (
          <>
            {r.judul}
            {ketua && (
              <span className="block text-xs font-normal leading-4 tracking-[0.24px] text-[var(--color-text-secondary)]">
                Ketua:{" "}
                <span className="font-semibold text-[var(--color-text-ink)]">
                  {ketua}
                </span>
              </span>
            )}
          </>
        );
      },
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
      key: "skema",
      header: "Skema",
      render: (r) =>
        r.skema ? (
          <span className="inline-block rounded-md bg-[var(--color-tint-secondary)] px-2.5 py-1 text-[11px] font-bold leading-[14px] tracking-[0.44px] text-[var(--color-primary-strong)]">
            {r.skema}
          </span>
        ) : (
          <span className="text-xs text-[var(--color-text-muted)]">-</span>
        ),
    },
    {
      key: "dana",
      header: "Dana",
      cellClassName:
        "whitespace-nowrap text-xs font-semibold tracking-[0.24px] text-[var(--color-text-secondary)]",
      render: (r) => formatRupiah(r.dana_nominal),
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
            detailLabel={`Lihat detail penelitian: ${r.judul}`}
            canUpdate={r.bisa_diubah}
            editHref={`${FORM_PATH}?id=${r.id}`}
            editLabel={`Edit penelitian: ${r.judul}`}
            deleteSlot={
              r.bisa_diubah ? (
                <HapusTridharmaButton
                  id={r.id}
                  judul={r.judul}
                  entityLabel="penelitian"
                  endpoint="/api/tridarma/kegiatan"
                />
              ) : null
            }
          />
        );
      },
    },
  ];
}

async function PenelitianContent({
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

  const [daftarSemua, listRes, scopeRes, opsiRes, dosenProfil] =
    await Promise.all([
      apiGetDaftarDosen(),
      belumTerhubung
        ? Promise.resolve(null)
        : perluPilih
          ? apiGetKegiatanList({
              jenis: "penelitian",
              page: 1,
              pageSize: TRIDARMA_PAGE_SIZE,
            })
          : apiGetKegiatanList({
              jenis: "penelitian",
              q: firstParam(sp.q)?.trim().slice(0, 100) || undefined,
              tahun: toPositiveInt(firstParam(sp.tahun)),
              skema: firstParam(sp.skema)?.trim() || undefined,
              dosen_id: dosenId,
              page,
              pageSize: TRIDARMA_PAGE_SIZE,
            }),
      belumTerhubung
        ? Promise.resolve(null)
        : apiGetKegiatanList({
            jenis: "penelitian",
            dosen_id: perluPilih ? undefined : dosenId,
            page: 1,
            pageSize: 50,
          }),
      apiGetOpsi({
        untuk: "kegiatan",
        jenis: "penelitian",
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

  const totalPages = Math.max(1, Math.ceil(total / TRIDARMA_PAGE_SIZE));
  const from = total === 0 ? 0 : (page - 1) * TRIDARMA_PAGE_SIZE + 1;
  const to = (page - 1) * TRIDARMA_PAGE_SIZE + rows.length;
  const hasFilter = hasActiveTridharmaFilter(sp, ACTIVE_FILTER_KEYS);
  const resetHref =
    dosenParam !== undefined ? `${BASE_PATH}?dosen=${dosenParam}` : BASE_PATH;

  return (
    <>
      <TridharmaPageHeader
        title="Data Penelitian"
        subtitle={
          !perluPilih && !milikSendiri
            ? (dosenProfil?.nama ?? "Penelitian dosen")
            : undefined
        }
        basePath={BASE_PATH}
        showBackToOwnLink={
          personal && dosenParam !== undefined && !milikSendiri
        }
        backToOwnLabel="Kembali ke penelitian saya"
        totalBadge={
          listRes
            ? {
                icon: <BookOpen className="size-5" aria-hidden />,
                label: "Total Penelitian",
                valueText: `${totalScope} Proposal & Laporan`,
              }
            : undefined
        }
        createAction={
          perms.canCreate && milikSendiri
            ? { href: FORM_PATH, label: "Tambah Penelitian" }
            : undefined
        }
      />

      {perluPilih ? (
        <>
          <section className={cn(tridharmaCardClass, "p-4")}>
            <h2 className="mb-2 text-center text-sm font-semibold text-[var(--color-text-secondary)]">
              Jumlah penelitian per tahun (seluruh dosen)
            </h2>
            <TridharmaTrendChart data={grafik} label="penelitian" />
          </section>

          <DaftarDosen
            dosen={daftarDosen}
            idSaya={session?.dosen_id}
            idAktif={dosenId}
            hrefBase={`${BASE_PATH}?dosen=`}
            desc={`${daftarDosen.length} dosen`}
          />

          <DataTable
            minWidthClassName="min-w-[860px]"
            icon={
              <BookOpen
                className="size-4 text-[var(--color-primary-strong)]"
                aria-hidden
              />
            }
            title="Penelitian Terbaru"
            headerActions={
              <p className="text-[13px] leading-[18px] text-[var(--color-text-secondary)]">
                {TRIDARMA_PAGE_SIZE} terbaru dari {totalScope} penelitian
              </p>
            }
            columns={getPenelitianColumns(1, detailHref)}
            data={rows}
            getRowKey={(r) => r.id}
            emptyState={{
              icon: <BookOpen className="size-6" aria-hidden />,
              title: "Belum ada data penelitian tercatat",
              description:
                "Kegiatan penelitian dari seluruh dosen Program Studi RPL akan tampil di sini.",
            }}
          />
        </>
      ) : belumTerhubung || !listRes ? (
        <TridharmaUnlinkedSection
          entityLabel="penelitian"
          daftarDosen={daftarDosen}
          basePath={BASE_PATH}
        />
      ) : (
        <>
          <section className={cn(tridharmaCardClass, "p-4")}>
            <h2 className="mb-2 text-center text-sm font-semibold text-[var(--color-text-secondary)]">
              Jumlah penelitian per tahun
            </h2>
            <TridharmaTrendChart data={grafik} label="penelitian" />
          </section>

          <DaftarDosen
            dosen={daftarDosen}
            idSaya={session?.dosen_id}
            idAktif={dosenId}
            hrefBase={`${BASE_PATH}?dosen=`}
            desc={`${daftarDosen.length} dosen`}
          />

          <DataTable
            minWidthClassName="min-w-[860px]"
            topContent={
              <TridharmaFilterBar
                basePath={BASE_PATH}
                searchPlaceholder="Cari judul penelitian..."
                searchAriaLabel="Cari penelitian"
                searchDefaultValue={firstParam(sp.q) ?? ""}
                hiddenInputs={{ dosen: dosenParam }}
                selectFilters={[
                  {
                    name: "tahun",
                    label: "Tahun:",
                    allLabel: "Semua Tahun",
                    defaultValue: firstParam(sp.tahun) ?? "",
                    options: opsiRes.tahun ?? [],
                  },
                  {
                    name: "skema",
                    label: "Skema:",
                    allLabel: "Semua Skema",
                    defaultValue: firstParam(sp.skema) ?? "",
                    options: opsiRes.skema ?? [],
                  },
                ]}
                bisaSinkron={bisaSinkron}
                resetHref={resetHref}
                summary={{
                  from,
                  to,
                  total,
                  entityLabel: "penelitian",
                  showSyncInfo: Boolean(dosenProfil),
                  lastSyncedAt: dosenProfil?.last_synced_at
                    ? new Date(dosenProfil.last_synced_at)
                    : null,
                }}
              />
            }
            columns={getPenelitianColumns(
              (page - 1) * TRIDARMA_PAGE_SIZE + 1,
              detailHref,
            )}
            data={rows}
            getRowKey={(r) => r.id}
            emptyState={
              hasFilter
                ? {
                    icon: <Search className="size-6" aria-hidden />,
                    title: "Penelitian tidak ditemukan",
                    description:
                      "Tidak ada data penelitian yang cocok dengan kata kunci atau filter yang dipilih.",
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
                    title: "Belum ada kegiatan penelitian tercatat",
                    description:
                      perms.canCreate && milikSendiri
                        ? "Tarik data otomatis dari SINTA atau tambahkan penelitian manual pertama Anda."
                        : "Belum ada data penelitian yang tercatat untuk dosen ini.",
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
                          Tambah Penelitian Pertama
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
              itemLabel: "penelitian",
              buildHref: (p) => buildTridharmaHref(BASE_PATH, sp, FILTER_KEYS, p),
            }}
          />
        </>
      )}
    </>
  );
}

function PenelitianSkeleton() {
  return (
    <>
      <div className="h-[100px] animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
      <div className="h-[420px] animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
      <div className="h-[400px] animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
    </>
  );
}

export default function PenelitianPage({
  searchParams,
}: {
  searchParams: Promise<TridharmaSearchParams>;
}) {
  return (
    <div className="flex flex-col gap-4 pb-6">
      <div className="flex flex-col gap-6 px-6 pt-4">
        <Suspense fallback={<PenelitianSkeleton />}>
          <PenelitianContent searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
