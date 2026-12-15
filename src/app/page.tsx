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
      <section className="relative overflow-hidden rounded-2xl bg-linear-to-r from-[#00288e] via-[#1e40af] to-[#006591] p-8 text-white shadow-md dark:from-[#0f2454] dark:via-[#16316e] dark:to-[#0f4466]">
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
                href="/tridharma"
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
        <section className="flex flex-col justify-between rounded-2xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-tint-primary)] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.5px] text-[var(--color-primary-strong)]">
                <Inbox className="size-4" aria-hidden />
                Modul 4 · Arsip Program Studi
              </span>
              {!perms.canViewArsip && (
                <span className="rounded-full bg-[var(--color-tint-secondary)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-text-secondary)]">
                  Khusus Dosen & Staf
                </span>
              )}
            </div>

            <h2 className="mt-4 font-[family-name:var(--font-lexend)] text-xl font-bold text-[var(--color-text-ink)]">
              Repositori & Jadwal Retensi Arsip Digital
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-[var(--color-text-secondary)]">
              Pencatatan berkas naskah dinas, klasifikasi kode kategori arsip,
              perhitungan masa retensi aktif dan inaktif (JRA) otomatis, serta
              validasi dokumen program studi.
            </p>

            {perms.canViewArsip && (
              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Link
                  href="/arsip"
                  className="flex items-center gap-2.5 rounded-xl bg-[var(--color-tint-primary)] px-4 py-3 text-sm font-semibold text-[var(--color-text-ink)] transition-colors hover:bg-[var(--color-tint-secondary)]"
                >
                  <LayoutDashboard
                    className="size-4 shrink-0 text-[var(--color-primary-strong)]"
                    aria-hidden
                  />
                  Dashboard Arsip
                </Link>
                <Link
                  href="/arsip/daftar"
                  className="flex items-center gap-2.5 rounded-xl bg-[var(--color-tint-primary)] px-4 py-3 text-sm font-semibold text-[var(--color-text-ink)] transition-colors hover:bg-[var(--color-tint-secondary)]"
                >
                  <Inbox
                    className="size-4 shrink-0 text-[var(--color-primary-strong)]"
                    aria-hidden
                  />
                  Daftar Arsip
                </Link>
                {perms.canViewKategori && (
                  <Link
                    href="/arsip/kategori"
                    className="flex items-center gap-2.5 rounded-xl bg-[var(--color-tint-primary)] px-4 py-3 text-sm font-semibold text-[var(--color-text-ink)] transition-colors hover:bg-[var(--color-tint-secondary)]"
                  >
                    <FolderOpen
                      className="size-4 shrink-0 text-[var(--color-primary-strong)]"
                      aria-hidden
                    />
                    Kategori Klasifikasi
                  </Link>
                )}
                {perms.canViewLogAktivitas && (
                  <Link
                    href="/log"
                    className="flex items-center gap-2.5 rounded-xl bg-[var(--color-tint-primary)] px-4 py-3 text-sm font-semibold text-[var(--color-text-ink)] transition-colors hover:bg-[var(--color-tint-secondary)]"
                  >
                    <ScrollText
                      className="size-4 shrink-0 text-[var(--color-primary-strong)]"
                      aria-hidden
                    />
                    Log Aktivitas Sistem
                  </Link>
                )}
              </div>
            )}
          </div>

          <div className="mt-6 border-t border-[var(--color-border-default)] pt-4">
            {perms.canViewArsip ? (
              <Link
                href="/arsip"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-primary-strong)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text-inverse)] transition-colors hover:bg-[var(--color-primary)]"
              >
                Buka Modul Arsip
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            ) : (
              <p className="text-xs leading-5 text-[var(--color-text-secondary)]">
                {session
                  ? "Peran akun Anda hanya memiliki akses baca ke Modul Tridharma."
                  : "Silakan masuk menggunakan akun Dosen, Kaprodi, atau Staf Kaprodi untuk mengakses Modul Arsip."}
              </p>
            )}
          </div>
        </section>

        {/* Kartu Modul 7: Tridharma Dosen */}
        <section className="flex flex-col justify-between rounded-2xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-tint-primary)] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.5px] text-[var(--color-primary-strong)]">
                <BookOpen className="size-4" aria-hidden />
                Modul 7 · Tridharma Dosen
              </span>
              <span className="rounded-full bg-[var(--color-success-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-success-text)]">
                Akses Terbuka
              </span>
            </div>

            <h2 className="mt-4 font-[family-name:var(--font-lexend)] text-xl font-bold text-[var(--color-text-ink)]">
              Pelaporan & Sinkronisasi SINTA Tridharma
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-[var(--color-text-secondary)]">
              Rekapitulasi dan pemantauan kinerja publikasi ilmiah, penelitian,
              pengabdian kepada masyarakat (PkM), HKI, serta karya buku dosen
              yang terintegrasi dengan SINTA.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Link
                href="/tridharma"
                className="flex items-center gap-2.5 rounded-xl bg-[var(--color-tint-primary)] px-4 py-3 text-sm font-semibold text-[var(--color-text-ink)] transition-colors hover:bg-[var(--color-tint-secondary)]"
              >
                <LayoutDashboard
                  className="size-4 shrink-0 text-[var(--color-primary-strong)]"
                  aria-hidden
                />
                Dashboard Tridharma
              </Link>
              <Link
                href="/tridharma/publikasi"
                className="flex items-center gap-2.5 rounded-xl bg-[var(--color-tint-primary)] px-4 py-3 text-sm font-semibold text-[var(--color-text-ink)] transition-colors hover:bg-[var(--color-tint-secondary)]"
              >
                <FileText
                  className="size-4 shrink-0 text-[var(--color-primary-strong)]"
                  aria-hidden
                />
                Publikasi Ilmiah
              </Link>
              <Link
                href="/tridharma/penelitian"
                className="flex items-center gap-2.5 rounded-xl bg-[var(--color-tint-primary)] px-4 py-3 text-sm font-semibold text-[var(--color-text-ink)] transition-colors hover:bg-[var(--color-tint-secondary)]"
              >
                <Microscope
                  className="size-4 shrink-0 text-[var(--color-primary-strong)]"
                  aria-hidden
                />
                Data Penelitian
              </Link>
              <Link
                href="/tridharma/pengabdian"
                className="flex items-center gap-2.5 rounded-xl bg-[var(--color-tint-primary)] px-4 py-3 text-sm font-semibold text-[var(--color-text-ink)] transition-colors hover:bg-[var(--color-tint-secondary)]"
              >
                <HeartHandshake
                  className="size-4 shrink-0 text-[var(--color-primary-strong)]"
                  aria-hidden
                />
                Data Pengabdian
              </Link>
              <Link
                href="/tridharma/hki"
                className="flex items-center gap-2.5 rounded-xl bg-[var(--color-tint-primary)] px-4 py-3 text-sm font-semibold text-[var(--color-text-ink)] transition-colors hover:bg-[var(--color-tint-secondary)]"
              >
                <ClipboardCheck
                  className="size-4 shrink-0 text-[var(--color-primary-strong)]"
                  aria-hidden
                />
                Kekayaan Intelektual (HKI)
              </Link>
              <Link
                href="/tridharma/buku"
                className="flex items-center gap-2.5 rounded-xl bg-[var(--color-tint-primary)] px-4 py-3 text-sm font-semibold text-[var(--color-text-ink)] transition-colors hover:bg-[var(--color-tint-secondary)]"
              >
                <BookOpen
                  className="size-4 shrink-0 text-[var(--color-primary-strong)]"
                  aria-hidden
                />
                Buku & Monograf
              </Link>
            </div>
          </div>

          <div className="mt-6 border-t border-[var(--color-border-default)] pt-4">
            <Link
              href="/tridharma"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-primary-strong)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text-inverse)] transition-colors hover:bg-[var(--color-primary)]"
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
          <div className="h-52 animate-pulse rounded-2xl bg-[var(--color-bg-surface)]" />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="h-80 animate-pulse rounded-2xl bg-[var(--color-bg-surface)]" />
            <div className="h-80 animate-pulse rounded-2xl bg-[var(--color-bg-surface)]" />
          </div>
        </div>
      }
    >
      <WelcomeContent />
    </Suspense>
  );
}
