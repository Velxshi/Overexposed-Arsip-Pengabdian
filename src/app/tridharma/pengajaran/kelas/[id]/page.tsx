import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ExternalLink, FileText, Pencil, Plus } from "lucide-react";

import { cn } from "@/lib/utils";
import { getSession } from "@/lib/session";
import { getPengajaranPermissions } from "@/lib/rbac";
import { apiGetKelasDetail, type ApiBerkas } from "@/lib/pengajaran-api-client";
import DataTable, { type DataTableColumn } from "@/components/Arsip/DataTable";
import HapusTridharmaButton from "@/components/Tridharma/HapusTridharmaButton";
import JenisBerkasBadge from "@/components/Tridharma/Pengajaran/JenisBerkasBadge";
import {
  tridharmaCardClass,
  TridharmaRowActions,
} from "@/components/Tridharma/TridharmaPageComponents";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Detail Kelas | Sistem Informasi RPL",
};

const BASE_PATH = "/tridharma/pengajaran";
const FORM_BERKAS = "/tridharma/pengajaran/berkas/formulir";
const FORM_KELAS = "/tridharma/pengajaran/kelas/formulir";

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-[11px] font-bold uppercase leading-[14px] tracking-[0.44px] text-[var(--color-text-secondary)]">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold leading-5 text-[var(--color-text-ink)]">
        {children}
      </p>
    </div>
  );
}

async function DetailContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const idNum = Number.parseInt(id, 10);
  if (!Number.isFinite(idNum) || idNum <= 0) notFound();

  const session = await getSession();
  if (!session) redirect("/sso/login");
  if (!getPengajaranPermissions(session).canViewPengajaran) redirect("/akses-ditolak");

  const kelas = await apiGetKelasDetail(idNum);
  if (!kelas) notFound();

  const milik = getPengajaranPermissions(session, kelas.dosen_id).canUpdateKelasBerkas;

  const kolom: DataTableColumn<ApiBerkas>[] = [
    {
      key: "no",
      header: "No",
      headerClassName: "w-14",
      cellClassName: "text-xs font-semibold text-[var(--color-text-ink)]",
      render: (_, i) => i + 1,
    },
    {
      key: "jenis",
      header: "Jenis",
      headerClassName: "w-[120px]",
      render: (r) => <JenisBerkasBadge jenis={r.jenis} />,
    },
    {
      key: "judul",
      header: "Judul",
      cellClassName: "whitespace-normal py-4 pr-6 text-sm font-semibold leading-5 text-[var(--color-text-ink)]",
      render: (r) => r.judul?.trim() || r.jenis,
    },
    {
      key: "keterangan",
      header: "Keterangan",
      cellClassName: "whitespace-normal pr-6 text-xs leading-4 text-[var(--color-text-secondary)]",
      render: (r) => r.keterangan?.trim() || "-",
    },
    {
      key: "link",
      header: "Link",
      headerClassName: "w-[110px]",
      render: (r) => (
        <a
          href={r.link}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary-strong)] underline underline-offset-2"
        >
          Buka
          <ExternalLink className="size-3.5" aria-hidden />
        </a>
      ),
    },
    ...(milik
      ? ([
          {
            key: "aksi",
            header: "Aksi",
            align: "right",
            headerClassName: "w-[110px]",
            render: (r) => (
              <TridharmaRowActions
                canUpdate
                editHref={`${FORM_BERKAS}?id=${r.id}`}
                editLabel={`Edit berkas: ${r.judul ?? r.jenis}`}
                deleteSlot={
                  <HapusTridharmaButton
                    id={r.id}
                    judul={r.judul?.trim() || r.jenis}
                    entityLabel="berkas"
                    endpoint="/api/tridarma/pengajaran/berkas_pengajaran"
                  />
                }
              />
            ),
          },
        ] as DataTableColumn<ApiBerkas>[])
      : []),
  ];

  return (
    <>
      <section
        className={cn(tridharmaCardClass, "flex flex-wrap items-center justify-between gap-4 p-6")}
      >
        <div>
          <Link
            href={BASE_PATH}
            className="mb-2 inline-flex items-center gap-2 text-xs font-semibold text-[var(--color-primary-strong)] hover:underline"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            Kembali ke daftar kelas
          </Link>
          <h1 className="font-heading text-[28px] font-bold leading-9 tracking-[-0.7px] text-[var(--color-text-ink)]">
            {kelas.matkul.nama}
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            {kelas.matkul.kode} · {kelas.tahun_ajaran} {kelas.semester}
          </p>
        </div>

        {milik && (
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`${FORM_KELAS}?id=${kelas.id}`}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--color-tint-primary)] px-4 text-sm font-semibold text-[var(--color-primary-strong)] hover:bg-[var(--color-tint-secondary)]"
            >
              <Pencil className="size-3.5" aria-hidden />
              Edit Kelas
            </Link>
            <Link
              href={`${FORM_BERKAS}?kelas=${kelas.id}`}
              className={cn(
                buttonVariants(),
                "h-auto gap-2 rounded-lg bg-[var(--color-primary-strong)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm hover:bg-[var(--color-primary)]",
              )}
            >
              <Plus className="size-3.5" aria-hidden />
              Tambah Berkas
            </Link>
          </div>
        )}
      </section>

      <section className={cn(tridharmaCardClass, "grid gap-5 p-6 sm:grid-cols-2 lg:grid-cols-4")}>
        <Info label="Dosen Pengampu">{kelas.dosen.nama ?? "-"}</Info>
        <Info label="SKS">{kelas.matkul.sks}</Info>
        <Info label="Tahun Ajaran">{kelas.tahun_ajaran}</Info>
        <Info label="Semester">{kelas.semester}</Info>
      </section>

      <DataTable
        minWidthClassName="min-w-[720px]"
        icon={<FileText className="size-4 text-[var(--color-primary-strong)]" aria-hidden />}
        title="Berkas Pengajaran"
        headerActions={
          <p className="text-[13px] leading-[18px] text-[var(--color-text-secondary)]">
            {kelas.berkas.length} berkas
          </p>
        }
        columns={kolom}
        data={kelas.berkas}
        getRowKey={(r) => r.id}
        emptyState={{
          icon: <FileText className="size-6" aria-hidden />,
          title: "Belum ada berkas",
          description: milik
            ? "Tambahkan link RPS, slide, soal ujian, atau berkas lain untuk kelas ini."
            : "Belum ada berkas yang dilampirkan untuk kelas ini.",
          action: milik ? (
            <Link
              href={`${FORM_BERKAS}?kelas=${kelas.id}`}
              className={cn(
                buttonVariants(),
                "h-auto min-h-[40px] gap-2 rounded-lg bg-[var(--color-primary-strong)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm hover:bg-[var(--color-primary)]",
              )}
            >
              <Plus className="size-3.5" aria-hidden />
              Tambah Berkas Pertama
            </Link>
          ) : undefined,
        }}
      />
    </>
  );
}

export default function DetailKelasPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="flex flex-col gap-4 pb-6">
      <div className="flex flex-col gap-6 px-6 pt-4">
        <Suspense fallback={<div className="h-[400px] animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />}>
          <DetailContent params={params} />
        </Suspense>
      </div>
    </div>
  );
}