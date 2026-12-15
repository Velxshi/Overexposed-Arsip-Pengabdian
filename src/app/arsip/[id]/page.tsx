import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  FolderOpen,
  Link2,
  Pencil,
  ShieldAlert,
  User,
  XCircle,
} from "lucide-react";

import { db } from "@/lib/db";
import {
  ARSIP_DETAIL_SELECT,
  formatArsipDetail,
  parseArsipIdParam,
  requireArsipViewer,
} from "@/lib/arsip";
import { getArsipPermissions } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import DeleteArsipButton from "@/components/Arsip/DeleteArsipButton";
import ValidasiArsipActions from "@/components/Arsip/ValidasiArsip/ValidasiArsipActions";

function formatDateId(date: Date) {
  return new Date(date).toLocaleDateString("id-ID", {
    timeZone: "UTC",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

const RETENSI_BADGE: Record<
  "Aktif" | "Inaktif" | "Dimusnahkan",
  { bg: string; text: string; dot: string }
> = {
  Aktif: {
    bg: "bg-[var(--color-success-bg)]",
    text: "text-[var(--color-success-text)]",
    dot: "bg-[var(--color-success-text)]",
  },
  Inaktif: {
    bg: "bg-[var(--color-warning-bg)]",
    text: "text-[var(--color-warning-text)]",
    dot: "bg-[var(--color-warning-text)]",
  },
  Dimusnahkan: {
    bg: "bg-[var(--color-danger-bg)]",
    text: "text-[var(--color-danger-solid)]",
    dot: "bg-[var(--color-danger-solid)]",
  },
};

const VALIDASI_BADGE: Record<
  "Pending" | "Diterima" | "Ditolak",
  { bg: string; text: string; label: string; icon: typeof Clock }
> = {
  Pending: {
    bg: "bg-[var(--color-warning-bg)]",
    text: "text-[var(--color-warning-text)]",
    label: "Menunggu Validasi",
    icon: Clock,
  },
  Diterima: {
    bg: "bg-[var(--color-success-bg)]",
    text: "text-[var(--color-success-text)]",
    label: "Diterima Kaprodi",
    icon: CheckCircle2,
  },
  Ditolak: {
    bg: "bg-[var(--color-danger-bg)]",
    text: "text-[var(--color-danger-solid)]",
    label: "Ditolak Kaprodi",
    icon: XCircle,
  },
};

function DetailItem({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs font-semibold uppercase tracking-[0.5px] text-[var(--color-text-secondary)]">
        {label}
      </dt>
      <dd
        className={cn(
          "text-sm font-semibold leading-6 text-[var(--color-text-ink)]",
          mono && "font-mono",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

async function DetailArsipContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id: rawId }, sp] = await Promise.all([params, searchParams]);

  const auth = await requireArsipViewer();
  if (!auth.ok) {
    redirect(auth.response.status === 401 ? "/login" : "/");
  }
  const { canManageArsip, canValidate } = getArsipPermissions(auth.session);
  const fromParam = Array.isArray(sp.from) ? sp.from[0] : sp.from;
  const fromValidasi = fromParam === "validasi" && canValidate;

  const arsipId = parseArsipIdParam(rawId);
  if (arsipId === null) notFound();

  const row = await db.arsip.findUnique({
    where: { id: arsipId },
    select: ARSIP_DETAIL_SELECT,
  });

  if (!row) notFound();

  const arsip = formatArsipDetail(row);
  const retensiStyle = RETENSI_BADGE[arsip.status_retensi];
  const validasiStyle = VALIDASI_BADGE[arsip.status_validasi];
  const ValidasiIcon = validasiStyle.icon;

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 p-6 font-(family-name:--font-plus-jakarta)">
      {/* Baris navigasi atas & tombol aksi */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href={fromValidasi ? "/arsip/validasi" : "/arsip/daftar"}
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--color-text-ink)] shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-colors hover:bg-[var(--color-tint-primary)]"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {fromValidasi
            ? "Kembali ke Validasi Arsip"
            : "Kembali ke Daftar Arsip"}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {canValidate && (
            <ValidasiArsipActions
              id={arsip.id}
              judul={arsip.judul}
              nomorArsip={arsip.nomor_arsip}
              nomorSurat={arsip.nomor_surat}
              linkBerkas={arsip.link_berkas}
              statusSekarang={arsip.status_validasi}
              catatanSekarang={arsip.catatan_validasi}
              variant="full"
            />
          )}

          {canManageArsip && (
            <>
              <Link
                href={`/arsip/daftar/${arsip.id}/edit`}
                className={cn(
                  buttonVariants(),
                  "h-auto gap-2 rounded-lg bg-[var(--color-primary-strong)] px-4 py-2.5 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm hover:bg-[var(--color-primary)]",
                )}
              >
                <Pencil className="size-3.5" aria-hidden />
                Ubah Arsip
              </Link>
              <div className="flex items-center rounded-lg border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-2 py-1 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
                <DeleteArsipButton
                  id={String(arsip.id)}
                  judul={arsip.judul}
                  redirectTo="/arsip/daftar"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Header Kartu Judul & Status */}
      <section className="rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-tint-secondary)] px-3 py-1 font-mono text-xs font-bold text-[var(--color-primary-strong)]">
            {arsip.nomor_arsip}
          </span>

          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold",
              retensiStyle.bg,
              retensiStyle.text,
            )}
          >
            <span className={cn("size-1.5 rounded-full", retensiStyle.dot)} />
            Status Retensi: {arsip.status_retensi}
          </span>

          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold",
              validasiStyle.bg,
              validasiStyle.text,
            )}
          >
            <ValidasiIcon className="size-3.5" aria-hidden />
            {validasiStyle.label}
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-bold leading-8 text-[var(--color-text-ink)]">
          {arsip.judul}
        </h1>

        {arsip.status_validasi === "Ditolak" && arsip.catatan_validasi && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[var(--color-danger-solid)]/30 bg-[var(--color-danger-bg)] px-4 py-3 text-sm text-[var(--color-danger-solid)]">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <div>
              <p className="font-bold">Catatan Penolakan Validasi:</p>
              <p className="mt-0.5">{arsip.catatan_validasi}</p>
            </div>
          </div>
        )}
      </section>

      {/* Grid Informasi Utama & Jadwal Retensi */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Informasi Utama */}
        <section className="overflow-hidden rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] shadow-[0_1px_2px_rgba(0,0,0,0.05)] lg:col-span-7">
          <div className="flex items-center gap-2 border-b border-[var(--color-border-default)] bg-[var(--color-tint-primary)] px-6 py-4 text-[var(--color-primary-strong)]">
            <FileText className="size-4.5" aria-hidden />
            <h2 className="text-base font-bold text-[var(--color-text-ink)]">
              Informasi Utama Arsip
            </h2>
          </div>

          <dl className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-2">
            <DetailItem
              label="Nomor Arsip"
              value={arsip.nomor_arsip}
              mono
            />
            <DetailItem
              label="No. Berkas / Naskah Dinas"
              value={arsip.nomor_surat}
              mono
            />
            <DetailItem
              label="Kategori Klasifikasi"
              value={
                <span className="inline-flex items-center gap-1.5">
                  <FolderOpen className="size-4 text-[var(--color-primary-strong)]" aria-hidden />
                  <span>
                    {arsip.kategori.nama}{" "}
                    <span className="font-mono text-xs text-[var(--color-primary-strong)]">
                      ({arsip.kategori.kode})
                    </span>
                  </span>
                </span>
              }
            />
            <DetailItem
              label="Tanggal Arsip"
              value={
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="size-4 text-[var(--color-primary-strong)]" aria-hidden />
                  {formatDateId(arsip.tanggal_arsip)}
                </span>
              }
            />
            <DetailItem
              label="Pencipta / Unit Pengolah"
              value={
                <span className="inline-flex items-center gap-1.5">
                  <User className="size-4 text-[var(--color-primary-strong)]" aria-hidden />
                  {arsip.pencipta_unit || "-"}
                </span>
              }
            />
            <DetailItem
              label="Terakhir Diperbarui"
              value={formatDateId(arsip.updated_at)}
            />

            <div className="sm:col-span-2">
              <DetailItem
                label="Keterangan"
                value={
                  <p className="whitespace-pre-wrap font-normal text-[var(--color-text-secondary)]">
                    {arsip.keterangan || "Tidak ada keterangan tambahan."}
                  </p>
                }
              />
            </div>
          </dl>
        </section>

        {/* Jadwal Retensi & Tautan Berkas */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          <section className="overflow-hidden rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
            <div className="flex items-center gap-2 border-b border-[var(--color-border-default)] bg-[var(--color-tint-primary)] px-6 py-4 text-[var(--color-primary-strong)]">
              <Clock className="size-4.5" aria-hidden />
              <h2 className="text-base font-bold text-[var(--color-text-ink)]">
                Jadwal Retensi Arsip (JRA)
              </h2>
            </div>

            <dl className="flex flex-col gap-4 p-6">
              <div className="rounded-lg bg-[var(--color-tint-primary)]/70 p-4">
                <DetailItem
                  label="Masa Retensi Aktif"
                  value={`${arsip.retensi_aktif_tahun} Tahun (Hingga ${formatDateId(
                    arsip.tanggal_habis_aktif,
                  )})`}
                />
              </div>

              <div className="rounded-lg bg-[var(--color-tint-primary)]/70 p-4">
                <DetailItem
                  label="Masa Retensi Inaktif"
                  value={`${arsip.retensi_inaktif_tahun} Tahun (Hingga ${formatDateId(
                    arsip.tanggal_habis_inaktif,
                  )})`}
                />
              </div>
            </dl>
          </section>

          <section className="overflow-hidden rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
            <div className="flex items-center gap-2 border-b border-[var(--color-border-default)] bg-[var(--color-tint-primary)] px-6 py-4 text-[var(--color-primary-strong)]">
              <Link2 className="size-4.5" aria-hidden />
              <h2 className="text-base font-bold text-[var(--color-text-ink)]">
                Berkas Digital Arsip
              </h2>
            </div>

            <div className="flex flex-col gap-4 p-6">
              <p className="break-all rounded-lg bg-[var(--color-tint-primary)] px-3.5 py-2.5 font-mono text-xs text-[var(--color-text-secondary)]">
                {arsip.link_berkas}
              </p>

              <a
                href={arsip.link_berkas}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[var(--color-primary-strong)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm transition-colors hover:bg-[var(--color-primary)]"
              >
                <ExternalLink className="size-4" aria-hidden />
                Buka Berkas Digital
              </a>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function DetailArsipPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-[var(--color-text-secondary)]">
          Memuat detail berkas arsip...
        </div>
      }
    >
      <DetailArsipContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
