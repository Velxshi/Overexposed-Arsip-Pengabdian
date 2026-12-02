import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertCircle,
  BookMarked,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { getSession } from "@/lib/session";
import { getPengajaranPermissions } from "@/lib/rbac";
import { apiGetMatkulList, type ApiMatkul } from "@/lib/pengajaran-api-client";
import DataTable, { type DataTableColumn } from "@/components/Arsip/DataTable";
import HapusTridharmaButton from "@/components/Tridharma/HapusTridharmaButton";
import PengajaranTabs from "@/components/Tridharma/Pengajaran/PengajaranTabs";
import {
  buildTridharmaHref,
  firstParam,
  toPositiveInt,
  tridharmaCardClass,
  TridharmaFilterBar,
  TridharmaPageHeader,
  TridharmaRowActions,
  type TridharmaSearchParams,
} from "@/components/Tridharma/TridharmaPageComponents";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Mata Kuliah | Sistem Informasi RPL",
};

const BASE_PATH = "/tridharma/pengajaran/matkul";
const FORM_PATH = "/tridharma/pengajaran/matkul/formulir";
const PAGE_SIZE = 10;
const FILTER_KEYS = ["q"] as const;

async function MatkulContent({
  searchParams,
}: {
  searchParams: Promise<TridharmaSearchParams>;
}) {
  const sp = await searchParams;
  const session = await getSession();
  if (!session) redirect("/sso/login");

  const perms = getPengajaranPermissions(session);
  if (!perms.canViewPengajaran) redirect("/akses-ditolak");
  const kelola = perms.canManageMatkul;

  const q = firstParam(sp.q)?.trim().slice(0, 100) ?? "";
  const matkulRes = await apiGetMatkulList(q || undefined);

  if (matkulRes === null) {
    return (
      <>
        <TridharmaPageHeader
          title="Mata Kuliah"
          basePath={BASE_PATH}
          createAction={
            kelola
              ? { href: FORM_PATH, label: "Tambah Mata Kuliah" }
              : undefined
          }
        />

        <PengajaranTabs aktif="matkul" />

        <section
          role="alert"
          className={cn(
            tridharmaCardClass,
            "flex items-start gap-3 border border-[var(--color-danger-solid)]/25 bg-[var(--color-danger-bg)] p-6 text-sm text-[var(--color-danger-solid)]",
          )}
        >
          <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden />
          <div>
            <p className="font-semibold">Gagal memuat daftar mata kuliah</p>
            <p className="mt-1 text-xs leading-5 opacity-90">
              Terjadi kesalahan saat mengambil daftar mata kuliah dari server.
              Data tidak hilang; muat ulang halaman untuk mencoba lagi.
            </p>
          </div>
        </section>
      </>
    );
  }

  const semua = matkulRes;
  const total = semua.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(toPositiveInt(firstParam(sp.page)) ?? 1, totalPages);
  const rows = semua.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = (page - 1) * PAGE_SIZE + rows.length;

  const kolom: DataTableColumn<ApiMatkul>[] = [
    {
      key: "no",
      header: "No",
      headerClassName: "w-14",
      cellClassName: "text-xs font-semibold text-[var(--color-text-ink)]",
      render: (_, i) => (page - 1) * PAGE_SIZE + i + 1,
    },
    {
      key: "kode",
      header: "Kode",
      headerClassName: "w-[140px]",
      cellClassName:
        "text-xs font-semibold tracking-[0.24px] text-[var(--color-text-ink)]",
      render: (r) => r.kode,
    },
    {
      key: "nama",
      header: "Nama Mata Kuliah",
      cellClassName:
        "whitespace-normal py-5 pr-6 text-sm font-semibold leading-5 text-[var(--color-text-ink)]",
      render: (r) => r.nama,
    },
    {
      key: "sks",
      header: "SKS",
      headerClassName: "w-[80px]",
      cellClassName: "text-xs font-semibold text-[var(--color-text-ink)]",
      render: (r) => r.sks,
    },
    {
      key: "kelas",
      header: "Kelas",
      headerClassName: "w-[90px]",
      cellClassName: "text-xs font-semibold text-[var(--color-text-ink)]",
      render: (r) => r.jumlah_kelas ?? 0,
    },
    ...(kelola
      ? ([
          {
            key: "aksi",
            header: "Aksi",
            align: "right",
            headerClassName: "w-[110px]",
            render: (r) => (
              <TridharmaRowActions
                canUpdate
                editHref={`${FORM_PATH}?id=${r.id}`}
                editLabel={`Edit mata kuliah: ${r.nama}`}
                deleteSlot={
                  <HapusTridharmaButton
                    id={r.id}
                    judul={`${r.kode} - ${r.nama}`}
                    entityLabel="mata kuliah"
                    endpoint="/api/tridarma/pengajaran/matkul"
                  />
                }
              />
            ),
          },
        ] as DataTableColumn<ApiMatkul>[])
      : []),
  ];

  return (
    <>
      <TridharmaPageHeader
        title="Mata Kuliah"
        basePath={BASE_PATH}
        createAction={
          kelola ? { href: FORM_PATH, label: "Tambah Mata Kuliah" } : undefined
        }
      />

      <PengajaranTabs aktif="matkul" />

      <DataTable
        minWidthClassName="min-w-[640px]"
        topContent={
          <TridharmaFilterBar
            basePath={BASE_PATH}
            searchPlaceholder="Cari kode atau nama mata kuliah..."
            searchAriaLabel="Cari mata kuliah"
            searchDefaultValue={q}
            selectFilters={[]}
            resetHref={BASE_PATH}
            summary={{ from, to, total, entityLabel: "mata kuliah" }}
          />
        }
        columns={kolom}
        data={rows}
        getRowKey={(r) => r.id}
        emptyState={
          q
            ? {
                icon: <Search className="size-6" aria-hidden />,
                title: "Mata kuliah tidak ditemukan",
                description:
                  "Tidak ada mata kuliah yang cocok dengan kata kunci.",
                action: (
                  <Link
                    href={BASE_PATH}
                    className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[var(--color-tint-secondary)] px-4 py-2 text-xs font-semibold text-[var(--color-text-ink)] hover:bg-[var(--color-tint-sky)]"
                  >
                    <RotateCcw className="size-3.5" aria-hidden />
                    Reset Pencarian
                  </Link>
                ),
              }
            : {
                icon: <BookMarked className="size-6" aria-hidden />,
                title: "Belum ada mata kuliah",
                description: kelola
                  ? "Tambahkan mata kuliah pertama agar dosen bisa membuat kelas."
                  : "Mata kuliah akan tampil di sini setelah ditambahkan Kaprodi atau Staff Kaprodi.",
                action: kelola ? (
                  <Link
                    href={FORM_PATH}
                    className={cn(
                      buttonVariants(),
                      "h-auto min-h-[40px] gap-2 rounded-lg bg-[var(--color-primary-strong)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm hover:bg-[var(--color-primary)]",
                    )}
                  >
                    <Plus className="size-3.5" aria-hidden />
                    Tambah Mata Kuliah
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
          itemLabel: "mata kuliah",
          buildHref: (p) => buildTridharmaHref(BASE_PATH, sp, FILTER_KEYS, p),
        }}
      />
    </>
  );
}

export default function MatkulPage({
  searchParams,
}: {
  searchParams: Promise<TridharmaSearchParams>;
}) {
  return (
    <div className="flex flex-col gap-4 pb-6">
      <div className="flex flex-col gap-6 px-6 pt-4">
        <Suspense
          fallback={
            <div className="h-[400px] animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
          }
        >
          <MatkulContent searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
