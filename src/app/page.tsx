import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Building2,
  ClipboardCheck,
  FileText,
  FolderOpen,
  HeartHandshake,
  Inbox,
  LayoutDashboard,
  LogIn,
  Microscope,
  ScrollText,
  ShieldCheck,
} from "lucide-react";

import { getArsipPermissions } from "@/lib/rbac";
import { getSession } from "@/lib/session";

async function WelcomeContent() {
  const session = await getSession();
  const perms = getArsipPermissions(session);

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 p-6 font-(family-name:--font-plus-jakarta)">
      {/* Hero Banner Selamat Datang */}
      <section className="relative overflow-hidden rounded-2xl bg-linear-to-r from-[#00288e] via-[#1e40af] to-[#006591] p-8 text-white shadow-md">
        <div
          aria-hidden
          className="absolute -bottom-12 -right-12 size-72 rounded-full bg-[#39b8fd]/20 blur-3xl"
        />

        <div className="relative max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold tracking-[0.44px] text-white backdrop-blur-sm">
              SI RPL UPI
            </span>
            <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white">
              <Building2 className="size-3.5" aria-hidden />
              Program Studi Rekayasa Perangkat Lunak
            </span>
            {session && (
              <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
                <ShieldCheck className="size-3.5" aria-hidden />
                Peran: {perms.role}
              </span>
            )}
          </div>

          <h1 className="mt-4 font-[family-name:var(--font-lexend)] text-3xl font-bold leading-tight tracking-[-0.6px] sm:text-4xl">
            Selamat Datang di Modul Arsip dan Tridharma
          </h1>

          <p className="mt-2.5 max-w-2xl text-sm leading-6 text-[#d6e2ff] sm:text-base">
            {session
              ? `Halo, ${session.name}. Pilih modul di bawah untuk mengakses pengelolaan arsip digital program studi atau pelaporan data Tridharma dosen.`
              : "Portal terpadu pengelolaan arsip naskah dinas serta publikasi, penelitian, pengabdian, HKI, dan karya buku dosen Program Studi Rekayasa Perangkat Lunak UPI Kampus Cibiru."}
          </p>

          {!session && (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#00288e] shadow-sm transition-colors hover:bg-[#eaedff]"
              >
                <LogIn className="size-4" aria-hidden />
                Masuk ke Sistem
              </Link>
              <Link
                href="/tridharma/dashboard"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
              >
                Lihat Data Publik Tridharma
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Grid Modul 4 (Arsip) & Modul 7 (Tridharma) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Kartu Modul 4: Arsip Program Studi */}
        <section className="flex flex-col justify-between rounded-2xl bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-lg bg-[#f2f3ff] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.5px] text-[#00288e]">
                <Inbox className="size-4" aria-hidden />
                Modul 4 · Arsip Program Studi
              </span>
              {!perms.canViewArsip && (
                <span className="rounded-full bg-[#eaedff] px-2.5 py-0.5 text-[11px] font-semibold text-[#444653]">
                  Khusus Dosen & Staf
                </span>
              )}
            </div>

            <h2 className="mt-4 font-[family-name:var(--font-lexend)] text-xl font-bold text-[#131b2e]">
              Repositori & Jadwal Retensi Arsip Digital
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-[#444653]">
              Pencatatan berkas naskah dinas, klasifikasi kode kategori arsip,
              perhitungan masa retensi aktif dan inaktif (JRA) otomatis, serta
              validasi dokumen program studi.
            </p>

            {perms.canViewArsip && (
              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Link
                  href="/arsip/dashboard"
                  className="flex items-center gap-2.5 rounded-xl bg-[#f2f3ff] px-4 py-3 text-sm font-semibold text-[#131b2e] transition-colors hover:bg-[#e2e7ff]"
                >
                  <LayoutDashboard
                    className="size-4 shrink-0 text-[#00288e]"
                    aria-hidden
                  />
                  Dashboard Arsip
                </Link>
                <Link
                  href="/arsip/daftar"
                  className="flex items-center gap-2.5 rounded-xl bg-[#f2f3ff] px-4 py-3 text-sm font-semibold text-[#131b2e] transition-colors hover:bg-[#e2e7ff]"
                >
                  <Inbox
                    className="size-4 shrink-0 text-[#00288e]"
                    aria-hidden
                  />
                  Daftar Arsip
                </Link>
                {perms.canViewKategori && (
                  <Link
                    href="/arsip/kategori"
                    className="flex items-center gap-2.5 rounded-xl bg-[#f2f3ff] px-4 py-3 text-sm font-semibold text-[#131b2e] transition-colors hover:bg-[#e2e7ff]"
                  >
                    <FolderOpen
                      className="size-4 shrink-0 text-[#00288e]"
                      aria-hidden
                    />
                    Kategori Klasifikasi
                  </Link>
                )}
                {perms.canViewLogAktivitas && (
                  <Link
                    href="/log"
                    className="flex items-center gap-2.5 rounded-xl bg-[#f2f3ff] px-4 py-3 text-sm font-semibold text-[#131b2e] transition-colors hover:bg-[#e2e7ff]"
                  >
                    <ScrollText
                      className="size-4 shrink-0 text-[#00288e]"
                      aria-hidden
                    />
                    Log Aktivitas Sistem
                  </Link>
                )}
              </div>
            )}
          </div>

          <div className="mt-6 border-t border-[#eaedff] pt-4">
            {perms.canViewArsip ? (
              <Link
                href="/arsip/dashboard"
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#00288e] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#001f6f]"
              >
                Buka Modul Arsip
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            ) : (
              <p className="text-xs leading-5 text-[#444653]">
                {session
                  ? "Peran akun Anda hanya memiliki akses baca ke Modul Tridharma."
                  : "Silakan masuk menggunakan akun Dosen, Kaprodi, atau Staf Kaprodi untuk mengakses Modul Arsip."}
              </p>
            )}
          </div>
        </section>

        {/* Kartu Modul 7: Tridharma Dosen */}
        <section className="flex flex-col justify-between rounded-2xl bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-lg bg-[#f2f3ff] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.5px] text-[#00288e]">
                <BookOpen className="size-4" aria-hidden />
                Modul 7 · Tridharma Dosen
              </span>
              <span className="rounded-full bg-[#d6f6e8] px-2.5 py-0.5 text-[11px] font-semibold text-[#176f41]">
                Akses Terbuka
              </span>
            </div>

            <h2 className="mt-4 font-[family-name:var(--font-lexend)] text-xl font-bold text-[#131b2e]">
              Pelaporan & Sinkronisasi SINTA Tridharma
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-[#444653]">
              Rekapitulasi dan pemantauan kinerja publikasi ilmiah, penelitian,
              pengabdian kepada masyarakat (PkM), HKI, serta karya buku dosen
              yang terintegrasi dengan SINTA.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Link
                href="/tridharma/dashboard"
                className="flex items-center gap-2.5 rounded-xl bg-[#f2f3ff] px-4 py-3 text-sm font-semibold text-[#131b2e] transition-colors hover:bg-[#e2e7ff]"
              >
                <LayoutDashboard
                  className="size-4 shrink-0 text-[#00288e]"
                  aria-hidden
                />
                Dashboard Tridharma
              </Link>
              <Link
                href="/tridharma/publikasi"
                className="flex items-center gap-2.5 rounded-xl bg-[#f2f3ff] px-4 py-3 text-sm font-semibold text-[#131b2e] transition-colors hover:bg-[#e2e7ff]"
              >
                <FileText
                  className="size-4 shrink-0 text-[#00288e]"
                  aria-hidden
                />
                Publikasi Ilmiah
              </Link>
              <Link
                href="/tridharma/penelitian"
                className="flex items-center gap-2.5 rounded-xl bg-[#f2f3ff] px-4 py-3 text-sm font-semibold text-[#131b2e] transition-colors hover:bg-[#e2e7ff]"
              >
                <Microscope
                  className="size-4 shrink-0 text-[#00288e]"
                  aria-hidden
                />
                Data Penelitian
              </Link>
              <Link
                href="/tridharma/pengabdian"
                className="flex items-center gap-2.5 rounded-xl bg-[#f2f3ff] px-4 py-3 text-sm font-semibold text-[#131b2e] transition-colors hover:bg-[#e2e7ff]"
              >
                <HeartHandshake
                  className="size-4 shrink-0 text-[#00288e]"
                  aria-hidden
                />
                Data Pengabdian
              </Link>
              <Link
                href="/tridharma/hki"
                className="flex items-center gap-2.5 rounded-xl bg-[#f2f3ff] px-4 py-3 text-sm font-semibold text-[#131b2e] transition-colors hover:bg-[#e2e7ff]"
              >
                <ClipboardCheck
                  className="size-4 shrink-0 text-[#00288e]"
                  aria-hidden
                />
                Kekayaan Intelektual (HKI)
              </Link>
              <Link
                href="/tridharma/buku"
                className="flex items-center gap-2.5 rounded-xl bg-[#f2f3ff] px-4 py-3 text-sm font-semibold text-[#131b2e] transition-colors hover:bg-[#e2e7ff]"
              >
                <BookOpen
                  className="size-4 shrink-0 text-[#00288e]"
                  aria-hidden
                />
                Buku & Monograf
              </Link>
            </div>
          </div>

          <div className="mt-6 border-t border-[#eaedff] pt-4">
            <Link
              href="/tridharma/dashboard"
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#1e40af] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1e3a9f]"
            >
              Buka Modul Tridharma
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 p-6">
          <div className="h-52 animate-pulse rounded-2xl bg-white" />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="h-80 animate-pulse rounded-2xl bg-white" />
            <div className="h-80 animate-pulse rounded-2xl bg-white" />
          </div>
        </div>
      }
    >
      <WelcomeContent />
    </Suspense>
  );
}
