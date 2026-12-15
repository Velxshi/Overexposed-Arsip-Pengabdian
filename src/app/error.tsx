"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("Kesalahan saat memuat halaman:", error);
  }, [error]);

  return (
    <div className="flex flex-1 items-center justify-center bg-[var(--color-bg-page)] px-4 py-12 font-(family-name:--font-plus-jakarta)">
      <section
        role="alert"
        aria-live="assertive"
        className="w-full max-w-lg rounded-2xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 text-center shadow-[0_1px_3px_rgba(11,42,76,0.08)] sm:p-8"
      >
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[var(--color-danger-bg)] text-[var(--color-danger-solid)]">
          <AlertTriangle className="size-7" aria-hidden="true" />
        </div>

        <h1 className="mt-4 text-xl font-bold text-[var(--color-text-ink)] sm:text-2xl">
          Gagal memuat data halaman
        </h1>
        <p className="mt-2 text-sm leading-6 text-[var(--color-text-secondary)]">
          Terjadi kendala saat mengambil data dari server. Silakan coba muat
          ulang halaman ini beberapa saat lagi.
        </p>

        {error.digest && (
          <p className="mt-3 font-mono text-xs text-[var(--color-text-muted)]">
            Kode referensi: {error.digest}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--color-primary-strong)] px-5 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm hover:bg-[var(--color-primary)]"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Coba Lagi
          </button>

          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-tint-primary)] px-5 text-sm font-semibold text-[var(--color-text-ink)] hover:bg-[var(--color-tint-secondary)]"
          >
            <Home className="size-4" aria-hidden="true" />
            Kembali ke Beranda
          </Link>
        </div>
      </section>
    </div>
  );
}
