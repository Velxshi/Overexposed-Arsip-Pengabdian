import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export const metadata: Metadata = {
  title: "Akses Ditolak | Sistem Informasi RPL",
};

type AksesDitolakSearchParams = Record<string, string | string[] | undefined>;

function PesanAksesDitolak({ dariSso }: { dariSso: boolean }) {
  return (
    <section
      aria-labelledby="judul-akses-ditolak"
      className="my-auto w-full max-w-md rounded-[18px] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 text-center shadow-[0px_4px_20px_rgba(11,42,76,0.06)] sm:p-8"
    >
      <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-[var(--color-danger-bg)] text-[var(--color-danger-solid)]">
        <ShieldAlert className="size-6" aria-hidden="true" />
      </div>

      <span className="mt-4 inline-block rounded-[6px] bg-[var(--color-danger-bg)] px-3 py-1 text-xs font-bold uppercase tracking-[0.6px] text-[var(--color-danger-solid)]">
        403 Akses Ditolak
      </span>

      <h1
        id="judul-akses-ditolak"
        className="mt-4 font-[family-name:var(--font-lexend)] text-[22px] font-bold leading-[28px] text-[var(--color-text-primary)] sm:text-[24px] sm:leading-[30px]"
      >
        {dariSso
          ? "Role Anda tidak diizinkan mengakses modul ini"
          : "Anda tidak memiliki izin membuka halaman ini"}
      </h1>

      <p className="mt-2.5 text-sm leading-[22px] text-[var(--color-text-secondary)]">
        {dariSso
          ? "Akun SSO yang sedang aktif di browser Anda belum memiliki hak akses untuk masuk ke modul ini. Keluar dari sesi SSO terlebih dahulu untuk masuk dengan akun lain, atau buka halaman publik Tridharma."
          : "Peran akun Anda tidak diizinkan untuk mengakses atau melakukan tindakan pada halaman ini."}
      </p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link
          href="/tridharma"
          className="inline-flex min-h-11 items-center justify-center rounded-[12px] bg-[var(--color-primary-strong)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text-inverse)] transition-colors hover:bg-[var(--color-primary)]"
        >
          Ke Halaman Tridharma
        </Link>
        <a
          href="/sso/logout"
          className="inline-flex min-h-11 items-center justify-center rounded-[12px] border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-tint-neutral)]"
        >
          {dariSso ? "Keluar dari SSO & Ganti Akun" : "Keluar & Ganti Akun"}
        </a>
      </div>
    </section>
  );
}

async function AksesDitolakContent({
  searchParams,
}: {
  searchParams: Promise<AksesDitolakSearchParams>;
}) {
  const sp = await searchParams;
  const rawSumber = Array.isArray(sp.sumber) ? sp.sumber[0] : sp.sumber;
  const dariSso = rawSumber === "sso";
  return <PesanAksesDitolak dariSso={dariSso} />;
}

export default function AksesDitolakPage({
  searchParams,
}: {
  searchParams: Promise<AksesDitolakSearchParams>;
}) {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center bg-[var(--color-bg-page)] px-4 py-12">
      <Suspense fallback={<PesanAksesDitolak dariSso={false} />}>
        <AksesDitolakContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
