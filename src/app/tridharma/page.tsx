import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  Activity,
  BadgeCheck,
  BookCopy,
  BookOpen,
  Microscope,
  Plus,
  Users,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { getSession } from "@/lib/session";
import { getTridharmaPermissions } from "@/lib/rbac";
import { resolveTridharmaScope } from "@/lib/tridharma-scope";
import {
  apiGetDaftarDosen,
  apiGetProfilDosen,
  apiGetTridharmaDashboard,
  semesterSekarang,
  type DashboardAktivitas,
} from "@/lib/tridarma-api-client";
import DataTable, { type DataTableColumn } from "@/components/Arsip/DataTable";
import StatCard from "@/components/Tridharma/Dashboard/StatCard";
import RingkasanSinta from "@/components/Tridharma/Dashboard/RingkasanSinta";
import DaftarDosen, { pilihanDosen } from "@/components/Tridharma/DaftarDosen";
import {
  firstParam,
  tridharmaCardClass,
  type TridharmaSearchParams,
} from "@/components/Tridharma/TridharmaPageComponents";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Dashboard Tridharma | Sistem Informasi RPL",
  description:
    "Ringkasan kinerja publikasi, penelitian, pengabdian, HKI, dan buku dosen Program Studi RPL.",
};

const BASE_PATH = "/tridharma";
const HREF_DOSEN = `${BASE_PATH}?dosen=`;

const kategoriStyle: Record<string, { badge: string; dot: string }> = {
  Penelitian: {
    badge:
      "bg-[var(--color-tint-secondary)] text-[var(--color-primary-strong)]",
    dot: "bg-[var(--color-primary-strong)]",
  },
  Pengabdian: {
    badge: "bg-[var(--color-tint-sky)] text-[var(--color-text-ink)]",
    dot: "bg-[var(--color-secondary)]",
  },
  Buku: {
    badge: "bg-[var(--color-tint-accent)] text-[var(--color-warning-text)]",
    dot: "bg-[var(--color-accent)]",
  },
};

async function DashboardContent({
  searchParams,
}: {
  searchParams: Promise<TridharmaSearchParams>;
}) {
  await connection();
  const sp = await searchParams;
  const session = await getSession();
  const perms = getTridharmaPermissions(session);
  const nama = session?.name ?? "Pengguna";
  const semester = semesterSekarang();

  const { personal, dosenId, belumTerhubung, milikSendiri } =
    resolveTridharmaScope(session, firstParam(sp.dosen));
  const lihatDosenLain = dosenId !== undefined && !milikSendiri;

  const [dataRaw, daftarSemua, profil] = await Promise.all([
    belumTerhubung ? null : apiGetTridharmaDashboard(dosenId),
    apiGetDaftarDosen(),
    dosenId !== undefined ? apiGetProfilDosen(dosenId) : null,
  ]);

  const daftarDosen = pilihanDosen(daftarSemua, dosenId, session?.dosen_id);

  const dosenTidakAda = dosenId !== undefined && !profil;
  const data = dosenTidakAda ? null : dataRaw;

  const stats = data && [
    {
      icon: Microscope,
      label: "Penelitian",
      total: `${data.penelitian} Total`,
      value: String(data.penelitian),
      unit: "Kegiatan",
    },
    {
      icon: BadgeCheck,
      label: "IPRS Pengabdian",
      total: `${data.iprs} Total`,
      value: String(data.iprs),
      unit: "Berkas",
    },
    {
      icon: Users,
      label: "Pengabdian (PkM)",
      total: `${data.pengabdian} Total`,
      value: String(data.pengabdian),
      unit: "Program",
    },
    {
      icon: BookOpen,
      label: "Publikasi Ilmiah",
      total: `${data.publikasi} Total`,
      value: String(data.publikasi),
      unit: "Artikel",
      notes: [`Kuartil Q1/Q2 (${data.publikasiQ12})`],
    },
    {
      icon: BookCopy,
      label: "Buku & Monograf",
      total: `${data.buku} Total`,
      value: String(data.buku),
      unit: "Judul",
    },
  ];

  const columns: DataTableColumn<DashboardAktivitas>[] = [
    {
      key: "judul",
      header: "Judul Kegiatan / Berkas",
      cellClassName:
        "whitespace-normal py-5 pr-6 text-sm font-semibold leading-5 text-[var(--color-text-ink)]",
      render: (a) => (
        <>
          {a.judul}
          {a.detail && (
            <span className="line-clamp-2 text-xs font-normal leading-4 tracking-[0.24px] text-[var(--color-text-secondary)]">
              {a.detail}
            </span>
          )}
        </>
      ),
    },
    {
      key: "kategori",
      header: "Kategori",
      render: (a) => {
        const style = kategoriStyle[a.kategori] ?? {
          badge: "bg-[#eaedff] text-[#444653]",
          dot: "bg-[#757684]",
        };
        return (
          <span
            className={cn(
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold leading-[14px] tracking-[0.44px]",
              style.badge,
            )}
          >
            <span className={cn("size-1.5 rounded-full", style.dot)} />
            {a.kategori}
          </span>
        );
      },
    },
    {
      key: "tahun",
      header: "Tahun",
      headerClassName: "w-[110px]",
      cellClassName:
        "text-xs font-semibold leading-4 tracking-[0.24px] text-[var(--color-text-ink)]",
      render: (a) => a.tahun ?? "-",
    },
  ];

  return (
    <>
      <section
        className="rounded-xl p-6 text-[var(--color-text-inverse)]"
        style={{
          backgroundImage:
            "linear-gradient(110deg, var(--color-primary-strong) 45%, color-mix(in oklab, var(--color-primary-strong) 55%, var(--color-secondary)))",
        }}
      >
        <h1 className="font-heading text-[28px] font-bold leading-9 tracking-[-0.7px]">
          {lihatDosenLain ? (
            <>Tridharma {profil?.nama ?? "Dosen"}</>
          ) : (
            <>
              {personal ? "Selamat Datang kembali" : "Selamat Datang"}, {nama}{" "}
              <span aria-hidden>👋</span>
            </>
          )}
        </h1>
        <p className="mt-1 text-sm leading-5 opacity-90">
          {lihatDosenLain
            ? "Ringkasan Tridharma dosen Prodi Rekayasa Perangkat Lunak UPI"
            : personal
              ? "Portal Pelaporan Tridharma Dosen Prodi Rekayasa Perangkat Lunak UPI"
              : "Ringkasan Tridharma seluruh dosen Prodi Rekayasa Perangkat Lunak UPI"}{" "}
          · {semester}.
          {personal && lihatDosenLain && (
            <>
              {" · "}
              <Link href={BASE_PATH} className="font-semibold underline">
                Kembali ke dashboard saya
              </Link>
            </>
          )}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="rounded-full bg-[var(--color-bg-surface)] px-2.5 py-1 text-[11px] font-bold leading-[14px] tracking-[0.44px] text-[var(--color-primary-strong)]">
            {profil?.departemen ?? "Rekayasa Perangkat Lunak"}
          </span>
          {milikSendiri && session?.nip && (
            <span className="rounded-full bg-[var(--color-bg-surface)] px-2.5 py-1 text-[11px] font-bold leading-[14px] tracking-[0.44px] text-[var(--color-primary-strong)]">
              NIP: {session.nip}
            </span>
          )}
          {lihatDosenLain && !dosenTidakAda && (
            <Link
              href={`/tridharma/publikasi?dosen=${dosenId}`}
              className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold leading-[14px] tracking-[0.44px] text-[var(--color-text-inverse)] hover:bg-white/25"
            >
              Lihat publikasi
            </Link>
          )}
        </div>
      </section>

      {belumTerhubung || !data || !stats ? (
        <section
          className={cn(
            tridharmaCardClass,
            "flex flex-wrap items-center justify-between gap-3 p-6 text-sm text-[var(--color-text-secondary)]",
          )}
        >
          <p>
            {dosenTidakAda
              ? "Dosen yang dipilih tidak ditemukan. Pilih dosen lain dari daftar dosen."
              : "Akun ini belum terhubung ke data dosen, jadi statistik pribadi belum bisa ditampilkan."}
          </p>
          {!dosenTidakAda && (
            <Link
              href="/profil"
              className="inline-flex min-h-10 shrink-0 items-center rounded-lg bg-[var(--color-tint-secondary)] px-4 text-xs font-semibold text-[var(--color-primary-strong)] transition-colors hover:bg-[var(--color-tint-sky)]"
            >
              Isi SINTA ID di Profil
            </Link>
          )}
        </section>
      ) : (
        <section
          aria-label="Ringkasan Tridharma"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
        >
          {stats.map((s) => (
            <StatCard key={s.label} {...s} />
          ))}
        </section>
      )}

      {profil && <RingkasanSinta profil={profil} milikSendiri={milikSendiri} />}

      <DaftarDosen
        dosen={daftarDosen}
        idSaya={session?.dosen_id}
        hrefBase={HREF_DOSEN}
        desc={`Pilih dosen untuk melihat publikasi dan kegiatannya (${daftarDosen.length} dosen)`}
      />

      {data && (
        <DataTable
          minWidthClassName="min-w-[640px]"
          icon={
            <Activity
              className="size-4 text-[var(--color-primary-strong)]"
              aria-hidden
            />
          }
          title="Aktivitas Terbaru"
          headerActions={
            <p className="text-[13px] leading-[18px] text-[var(--color-text-secondary)]">
              {dosenId === undefined
                ? "Kegiatan dan buku terbaru dari seluruh dosen"
                : milikSendiri
                  ? "Kegiatan dan buku milik Anda"
                  : `Kegiatan dan buku ${profil?.nama ?? "dosen ini"}`}
            </p>
          }
          columns={columns}
          data={data.aktivitas}
          getRowKey={(a, idx) => `${a.kategori}-${a.judul}-${idx}`}
          emptyState={{
            icon: <Activity className="size-6" aria-hidden />,
            title: "Belum ada aktivitas Tridharma tercatat",
            description:
              perms.canCreate && milikSendiri
                ? "Tambahkan data penelitian, pengabdian, atau buku pertama Anda agar muncul pada ringkasan aktivitas ini."
                : "Kegiatan penelitian, pengabdian, dan buku yang tercatat akan tampil di sini.",
            action:
              perms.canCreate && milikSendiri ? (
                <Link
                  href="/tridharma/penelitian/formulir"
                  className={cn(
                    buttonVariants(),
                    "h-auto min-h-[40px] gap-2 rounded-lg bg-[var(--color-primary-strong)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[var(--color-primary)]",
                  )}
                >
                  <Plus className="size-3.5" aria-hidden />
                  Tambah Penelitian Pertama
                </Link>
              ) : undefined,
          }}
        />
      )}
    </>
  );
}

function DashboardSkeleton() {
  return (
    <>
      <div className="h-[140px] animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
      <div className="h-[200px] animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
      <div className="h-[320px] animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
    </>
  );
}

export default function TridharmaDashboardPage({
  searchParams,
}: {
  searchParams: Promise<TridharmaSearchParams>;
}) {
  return (
    <div className="flex flex-col gap-4 pb-6">
      <div className="flex flex-col gap-6 px-6 pt-4">
        <Suspense fallback={<DashboardSkeleton />}>
          <DashboardContent searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
