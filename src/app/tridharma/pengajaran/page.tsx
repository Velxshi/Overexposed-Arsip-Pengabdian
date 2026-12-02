import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  FileText,
  GraduationCap,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { getSession } from "@/lib/session";
import { getPengajaranPermissions } from "@/lib/rbac";
import { apiGetKelasList, type ApiKelasItem } from "@/lib/pengajaran-api-client";
import { SEMESTER_OPSI } from "@/lib/pengajaran-config";
import DataTable, { type DataTableColumn } from "@/components/Arsip/DataTable";
import HapusTridharmaButton from "@/components/Tridharma/HapusTridharmaButton";
import PengajaranTabs from "@/components/Tridharma/Pengajaran/PengajaranTabs";
import {
  buildTridharmaHref,
  firstParam,
  hasActiveTridharmaFilter,
  toPositiveInt,
  tridharmaCardClass,
  TridharmaFilterBar,
  TridharmaPageHeader,
  TridharmaRowActions,
  TridharmaSummaryCard,
  type TridharmaSearchParams,
} from "@/components/Tridharma/TridharmaPageComponents";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Data Pengajaran | Sistem Informasi RPL",
};

const BASE_PATH = "/tridharma/pengajaran";
const FORM_KELAS = "/tridharma/pengajaran/kelas/formulir";
const PAGE_SIZE = 10;
const FILTER_KEYS = ["q", "tahun_ajaran", "semester", "dosen"] as const;
const ACTIVE_FILTER_KEYS = FILTER_KEYS;

async function PengajaranContent({
  searchParams,
}: {
  searchParams: Promise<TridharmaSearchParams>;
}) {
  const sp = await searchParams;
  const session = await getSession();
  if (!session) redirect("/sso/login");

  const basePerms = getPengajaranPermissions(session);
  // Mahasiswa dan Umum tidak punya akses sama sekali ke pengajaran (PRD 5.4).
  if (!basePerms.canViewPengajaran) redirect("/akses-ditolak");

  const isDosen = basePerms.role === "Dosen";
  const punyaDosenId = session.dosen_id != null;
  const bisaTambah = basePerms.canManageOwnKelasBerkas && punyaDosenId;

  const kelasRes = await apiGetKelasList();
  if (kelasRes === null) {
    return (
      <>
        <TridharmaPageHeader
          title="Data Pengajaran"
          basePath={BASE_PATH}
          createAction={
            bisaTambah ? { href: FORM_KELAS, label: "Tambah Kelas" } : undefined
          }
        />

        <PengajaranTabs aktif="kelas" />

        <section
          role="alert"
          className={cn(
            tridharmaCardClass,
            "flex items-start gap-3 border border-[var(--color-danger-solid)]/25 bg-[var(--color-danger-bg)] p-6 text-sm text-[var(--color-danger-solid)]",
          )}
        >
          <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden />
          <div>
            <p className="font-semibold">Gagal memuat data kelas</p>
            <p className="mt-1 text-xs leading-5 opacity-90">
              Terjadi kesalahan saat mengambil daftar kelas dari server. Data
              Anda tidak hilang; muat ulang halaman untuk mencoba lagi.
            </p>
          </div>
        </section>
      </>
    );
  }

  const semua = kelasRes;

  // Filter diterapkan di server dari data yang sudah dibatasi hak akses oleh API.
  const q = firstParam(sp.q)?.trim().toLowerCase().slice(0, 100) ?? "";
  const tahunAjaran = firstParam(sp.tahun_ajaran)?.trim() ?? "";
  const semester = firstParam(sp.semester)?.trim() ?? "";
  const dosenId = toPositiveInt(firstParam(sp.dosen));

  const terfilter = semua.filter((k) => {
    if (tahunAjaran && k.tahun_ajaran !== tahunAjaran) return false;
    if (semester && k.semester !== semester) return false;
    if (dosenId !== undefined && k.dosen_id !== dosenId) return false;
    if (q) {
      const teks =
        `${k.matkul.kode} ${k.matkul.nama} ${k.dosen.nama ?? ""}`.toLowerCase();
      if (!teks.includes(q)) return false;
    }
    return true;
  });

  const tahunOpsi = Array.from(new Set(semua.map((k) => k.tahun_ajaran)))
    .sort()
    .reverse()
    .map((t) => ({ value: t, label: t }));
  const dosenOpsi = Array.from(
    new Map<number, string>(
      semua.map((k) => [k.dosen_id, k.dosen.nama ?? `Dosen #${k.dosen_id}`]),
    ),
  )
    .map(([value, label]) => ({ value: String(value), label }))
    .sort((a, b) => a.label.localeCompare(b.label, "id"));

  const total = terfilter.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(toPositiveInt(firstParam(sp.page)) ?? 1, totalPages);
  const rows = terfilter.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = (page - 1) * PAGE_SIZE + rows.length;

  const hasFilter = hasActiveTridharmaFilter(sp, ACTIVE_FILTER_KEYS);
  const totalBerkas = semua.reduce((n, k) => n + k.jumlah_berkas, 0);
  const totalMatkul = new Set(semua.map((k) => k.matkul_id)).size;

  const kolom: DataTableColumn<ApiKelasItem>[] = [
    {
      key: "no",
      header: "No",
      headerClassName: "w-14",
      cellClassName: "text-xs font-semibold text-[var(--color-text-ink)]",
      render: (_, i) => (page - 1) * PAGE_SIZE + i + 1,
    },
    {
      key: "matkul",
      header: "Mata Kuliah",
      cellClassName: "whitespace-normal py-5 pr-6",
      render: (r) => (
        <div>
          <p className="text-sm font-semibold leading-5 text-[var(--color-text-ink)]">
            {r.matkul.nama}
          </p>
          <p className="text-xs leading-4 text-[var(--color-text-secondary)]">
            {r.matkul.kode} · {r.matkul.sks} SKS
          </p>
        </div>
      ),
    },
    ...(!isDosen
      ? ([
          {
            key: "dosen",
            header: "Dosen",
            headerClassName: "w-[200px]",
            cellClassName:
              "whitespace-normal pr-4 text-sm text-[var(--color-text-ink)]",
            render: (r) => r.dosen.nama ?? "-",
          },
        ] as DataTableColumn<ApiKelasItem>[])
      : []),
    {
      key: "tahun_ajaran",
      header: "Tahun Ajaran",
      headerClassName: "w-[130px]",
      cellClassName:
        "text-xs font-semibold tracking-[0.24px] text-[var(--color-text-ink)]",
      render: (r) => r.tahun_ajaran,
    },
    {
      key: "semester",
      header: "Semester",
      headerClassName: "w-[110px]",
      cellClassName:
        "text-xs font-semibold tracking-[0.24px] text-[var(--color-text-ink)]",
      render: (r) => r.semester,
    },
    {
      key: "berkas",
      header: "Berkas",
      headerClassName: "w-[90px]",
      cellClassName: "text-xs font-semibold text-[var(--color-text-ink)]",
      render: (r) => r.jumlah_berkas,
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      headerClassName: "w-[130px]",
      render: (r) => {
        const milik = getPengajaranPermissions(
          session,
          r.dosen_id,
        ).canUpdateKelasBerkas;
        return (
          <TridharmaRowActions
            detailHref={`${BASE_PATH}/kelas/${r.id}`}
            detailLabel={`Lihat kelas dan berkas: ${r.matkul.nama}`}
            canUpdate={milik}
            editHref={`${FORM_KELAS}?id=${r.id}`}
            editLabel={`Edit kelas: ${r.matkul.nama}`}
            deleteSlot={
              milik ? (
                <HapusTridharmaButton
                  id={r.id}
                  judul={`${r.matkul.nama} (${r.tahun_ajaran} ${r.semester})`}
                  entityLabel="kelas"
                  endpoint="/api/tridarma/pengajaran/kelas"
                  peringatan={
                    r.jumlah_berkas > 0
                      ? `Semua berkas pengajaran di kelas ini (${r.jumlah_berkas} berkas) akan ikut terhapus secara permanen.`
                      : "Semua berkas pengajaran yang terhubung dengan kelas ini akan ikut terhapus secara permanen."
                  }
                />
              ) : null
            }
          />
        );
      },
    },
  ];

  const resetHref = BASE_PATH;

  return (
    <>
      <TridharmaPageHeader
        title="Data Pengajaran"
        basePath={BASE_PATH}
        createAction={
          bisaTambah ? { href: FORM_KELAS, label: "Tambah Kelas" } : undefined
        }
      />

      <PengajaranTabs aktif="kelas" />

      <div className="grid gap-4 sm:grid-cols-3">
        <TridharmaSummaryCard
          label="Total Kelas"
          value={semua.length}
          icon={<GraduationCap className="size-6" aria-hidden />}
        />
        <TridharmaSummaryCard
          label="Mata Kuliah"
          value={totalMatkul}
          icon={<BookOpen className="size-6" aria-hidden />}
        />
        <TridharmaSummaryCard
          label="Total Berkas"
          value={totalBerkas}
          icon={<FileText className="size-6" aria-hidden />}
        />
      </div>

      {basePerms.canManageOwnKelasBerkas && !punyaDosenId && (
        <section
          className={cn(
            tridharmaCardClass,
            "flex flex-wrap items-center justify-between gap-3 p-6 text-sm text-[var(--color-text-secondary)]",
          )}
        >
          <p>
            Akun ini belum terhubung ke data dosen. Isi SINTA ID terlebih dahulu
            agar kelas bisa ditambahkan.
          </p>
          <Link
            href="/profil"
            className="inline-flex min-h-10 shrink-0 items-center rounded-lg bg-[var(--color-tint-secondary)] px-4 text-xs font-semibold text-[var(--color-primary-strong)] transition-colors hover:bg-[var(--color-tint-sky)]"
          >
            Isi SINTA ID di Profil
          </Link>
        </section>
      )}

      <DataTable
        minWidthClassName="min-w-[760px]"
        topContent={
          <TridharmaFilterBar
            basePath={BASE_PATH}
            searchPlaceholder={
              isDosen ? "Cari mata kuliah..." : "Cari mata kuliah atau dosen..."
            }
            searchAriaLabel="Cari kelas"
            searchDefaultValue={firstParam(sp.q) ?? ""}
            selectFilters={[
              ...(!isDosen
                ? [
                    {
                      name: "dosen",
                      label: "Dosen:",
                      allLabel: "Semua Dosen",
                      defaultValue: firstParam(sp.dosen) ?? "",
                      options: dosenOpsi,
                    },
                  ]
                : []),
              {
                name: "tahun_ajaran",
                label: "Tahun Ajaran:",
                allLabel: "Semua",
                defaultValue: tahunAjaran,
                options: tahunOpsi,
              },
              {
                name: "semester",
                label: "Semester:",
                allLabel: "Semua",
                defaultValue: semester,
                options: SEMESTER_OPSI.map((s) => ({ value: s, label: s })),
              },
            ]}
            resetHref={resetHref}
            summary={{ from, to, total, entityLabel: "kelas" }}
          />
        }
        columns={kolom}
        data={rows}
        getRowKey={(r) => r.id}
        emptyState={
          hasFilter
            ? {
                icon: <Search className="size-6" aria-hidden />,
                title: "Kelas tidak ditemukan",
                description:
                  "Tidak ada kelas yang cocok dengan kata kunci atau filter yang dipilih.",
                action: (
                  <Link
                    href={resetHref}
                    className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[var(--color-tint-secondary)] px-4 py-2 text-xs font-semibold text-[var(--color-text-ink)] hover:bg-[var(--color-tint-sky)]"
                  >
                    <RotateCcw className="size-3.5" aria-hidden />
                    Reset Pencarian & Filter
                  </Link>
                ),
              }
            : {
                icon: <GraduationCap className="size-6" aria-hidden />,
                title: "Belum ada kelas tercatat",
                description: bisaTambah
                  ? "Tambahkan kelas pertama Anda, lalu lampirkan link RPS, slide, soal ujian, dan berkas lainnya."
                  : "Belum ada kelas yang tercatat.",
                action: bisaTambah ? (
                  <Link
                    href={FORM_KELAS}
                    className={cn(
                      buttonVariants(),
                      "h-auto min-h-[40px] gap-2 rounded-lg bg-[var(--color-primary-strong)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm hover:bg-[var(--color-primary)]",
                    )}
                  >
                    <Plus className="size-3.5" aria-hidden />
                    Tambah Kelas Pertama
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
          itemLabel: "kelas",
          buildHref: (p) => buildTridharmaHref(BASE_PATH, sp, FILTER_KEYS, p),
        }}
      />
    </>
  );
}

function PengajaranSkeleton() {
  return (
    <>
      <div className="h-[100px] animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
      <div className="h-[100px] animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
      <div className="h-[400px] animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
    </>
  );
}

export default function PengajaranPage({
  searchParams,
}: {
  searchParams: Promise<TridharmaSearchParams>;
}) {
  return (
    <div className="flex flex-col gap-4 pb-6">
      <div className="flex flex-col gap-6 px-6 pt-4">
        <Suspense fallback={<PengajaranSkeleton />}>
          <PengajaranContent searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
