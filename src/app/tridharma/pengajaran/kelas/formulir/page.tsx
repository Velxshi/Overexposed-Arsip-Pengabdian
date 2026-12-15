import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { FormulirKelas } from "@/components/Tridharma/Pengajaran/FormulirPengajaran";
import { getPengajaranPermissions } from "@/lib/rbac";
import { getSession } from "@/lib/session";
import { apiGetKelasDetail, apiGetMatkulList } from "@/lib/pengajaran-api-client";

export const metadata: Metadata = {
  title: "Formulir Kelas | Sistem Informasi RPL",
};

type SearchParams = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Konten({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const session = await getSession();
  if (!session) redirect("/login");

  // Dosen dan Kaprodi boleh menambah/mengubah kelas milik sendiri. Staff Kaprodi hanya melihat.
  if (!getPengajaranPermissions(session).canManageOwnKelasBerkas) redirect("/akses-ditolak");

  if (session.dosen_id == null) {
    return (
      <div className="mx-auto w-full max-w-[1280px] p-8">
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--color-bg-surface)] p-6 text-sm text-[var(--color-text-secondary)] shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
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
      </div>
    );
  }

  const matkul = await apiGetMatkulList();
  if (matkul === null) {
    return (
      <div className="mx-auto w-full max-w-[1280px] p-8">
        <section
          role="alert"
          className="rounded-xl bg-[var(--color-danger-bg)] p-6 text-sm text-[var(--color-danger-solid)]"
        >
          Gagal memuat daftar mata kuliah. Muat ulang halaman untuk mencoba lagi.
        </section>
      </div>
    );
  }

  const rawId = first(sp.id);
  if (rawId) {
    const idNum = Number.parseInt(rawId, 10);
    if (!Number.isFinite(idNum) || idNum <= 0) notFound();
    const kelas = await apiGetKelasDetail(idNum);
    if (!kelas) notFound();
    if (kelas.dosen_id !== session.dosen_id) redirect("/akses-ditolak");
    return (
      <FormulirKelas
        key={`edit-${kelas.id}`}
        matkul={matkul}
        awal={{
          id: kelas.id,
          matkul_id: kelas.matkul_id,
          tahun_ajaran: kelas.tahun_ajaran,
          semester: kelas.semester,
        }}
      />
    );
  }

  return <FormulirKelas key="create" matkul={matkul} />;
}

export default function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[var(--color-text-secondary)]">Memuat formulir...</div>}>
      <Konten searchParams={searchParams} />
    </Suspense>
  );
}