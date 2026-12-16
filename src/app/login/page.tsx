import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { DevLoginPanel } from "@/components/DevLoginPanel";
import { getSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Masuk | Sistem Informasi RPL",
  description:
    "Halaman masuk SSO SACIBIRU dan pengujian peran lokal Sistem Informasi RPL.",
};

const PESAN_ALASAN_LOGIN: Record<string, string> = {
  sesi_login_kedaluwarsa:
    "Sesi halaman login sebelumnya sudah kedaluwarsa atau sudah dipakai. Silakan klik masuk lagi untuk memulai login baru.",
  sesi_login_tidak_valid:
    "Data sesi login tidak valid. Silakan ulangi proses masuk.",
};

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ alasan?: string | string[] }>;
}) {
  await connection();
  const [currentSession, sp] = await Promise.all([getSession(), searchParams]);
  const isDevEnabled = process.env.NODE_ENV !== "production";
  const rawAlasan = Array.isArray(sp.alasan) ? sp.alasan[0] : sp.alasan;
  const pesanAlasan =
    !currentSession && rawAlasan ? PESAN_ALASAN_LOGIN[rawAlasan] : undefined;

  return (
    <div className="flex flex-col gap-4">
      {pesanAlasan && (
        <div
          role="alert"
          className="rounded-[12px] border border-[var(--color-warning-text)]/25 bg-[var(--color-warning-bg)] px-4 py-3 text-[13px] font-medium leading-[20px] text-[var(--color-warning-text)]"
        >
          {pesanAlasan}
        </div>
      )}
      <DevLoginPanel
        isDevEnabled={isDevEnabled}
        currentSession={currentSession}
      />
    </div>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ alasan?: string | string[] }>;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center bg-[var(--color-bg-page)] px-4 py-8 sm:px-6">
      <div className="my-auto w-full max-w-[520px] overflow-hidden rounded-[24px] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] shadow-[0px_8px_28px_rgba(11,42,76,0.06)]">
        <header className="rounded-br-[24px] bg-[var(--color-primary)] px-6 py-6 text-white dark:bg-[#13295c] sm:px-8">
          <p className="text-[12px] font-semibold uppercase tracking-[0.6px] text-[var(--color-secondary)]">
            Program Studi RPL UPI Kampus Cibiru
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-lexend)] text-[24px] font-bold leading-[28px] sm:text-[28px] sm:leading-[32px]">
            Masuk Sistem Informasi
          </h1>
          <p className="mt-2 text-[13px] leading-[20px] text-[#e3e8ff]">
            Portal terintegrasi untuk modul Tridarma Dosen dan Arsip Program Studi.
          </p>
        </header>

        <div className="p-6 sm:p-8">
          <Suspense
            fallback={
              <div
                role="status"
                aria-live="polite"
                className="flex flex-col gap-3 py-6"
              >
                <div className="h-12 w-full animate-pulse rounded-[12px] bg-[var(--color-tint-neutral)]" />
                <div className="h-32 w-full animate-pulse rounded-[12px] bg-[var(--color-tint-neutral)]" />
                <p className="text-center text-[12px] text-[var(--color-text-muted)]">
                  Memeriksa status sesi...
                </p>
              </div>
            }
          >
            <LoginContent searchParams={searchParams} />
          </Suspense>

          <footer className="mt-6 border-t border-[var(--color-border-default)] pt-4 text-center">
            <Link
              href="/"
              prefetch={false}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] px-3 text-[13px] font-semibold text-[var(--color-primary-strong)] hover:underline"
            >
              Kembali ke Beranda
            </Link>
          </footer>
        </div>
      </div>
    </main>
  );
}
