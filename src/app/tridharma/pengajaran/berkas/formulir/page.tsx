import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";

import { FormulirBerkas } from "@/components/Tridharma/Pengajaran/FormulirPengajaran";
import { getPengajaranPermissions } from "@/lib/rbac";
import { getSession } from "@/lib/session";
import { apiGetBerkasDetail, apiGetKelasDetail } from "@/lib/pengajaran-api-client";

export const metadata: Metadata = {
  title: "Formulir Berkas Pengajaran | Sistem Informasi RPL",
};

type SearchParams = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function angka(v: string | undefined): number | null {
  const n = Number.parseInt(v ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

async function Konten({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const session = await getSession();
  if (!session) redirect("/login");

  // Dosen dan Kaprodi pemilik kelas boleh menambah/mengubah berkas.
  if (!getPengajaranPermissions(session).canManageOwnKelasBerkas) redirect("/akses-ditolak");
  if (session.dosen_id == null) redirect("/akses-ditolak");

  const idBerkas = angka(first(sp.id));
  if (first(sp.id) && idBerkas === null) notFound();

  if (idBerkas !== null) {
    const berkas = await apiGetBerkasDetail(idBerkas);
    if (!berkas) notFound();
    if (berkas.kelas.dosen_id !== session.dosen_id) redirect("/akses-ditolak");
    return (
      <FormulirBerkas
        key={`edit-${berkas.id}`}
        kelasId={berkas.kelas.id}
        kelasLabel={`${berkas.kelas.matkul.kode} - ${berkas.kelas.matkul.nama} (${berkas.kelas.tahun_ajaran} ${berkas.kelas.semester})`}
        awal={{
          id: berkas.id,
          jenis: berkas.jenis,
          judul: berkas.judul ?? "",
          link: berkas.link,
          keterangan: berkas.keterangan ?? "",
        }}
      />
    );
  }

  const idKelas = angka(first(sp.kelas));
  if (idKelas === null) notFound();
  const kelas = await apiGetKelasDetail(idKelas);
  if (!kelas) notFound();
  if (kelas.dosen_id !== session.dosen_id) redirect("/akses-ditolak");

  return (
    <FormulirBerkas
      key={`create-${kelas.id}`}
      kelasId={kelas.id}
      kelasLabel={`${kelas.matkul.kode} - ${kelas.matkul.nama} (${kelas.tahun_ajaran} ${kelas.semester})`}
    />
  );
}

export default function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[var(--color-text-secondary)]">Memuat formulir...</div>}>
      <Konten searchParams={searchParams} />
    </Suspense>
  );
}