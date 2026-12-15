import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";

import FormulirKegiatan from "@/components/Tridharma/Pengabdian/FormulirKegiatan";
import { getSession } from "@/lib/session";
import { apiGetKegiatanDetail } from "@/lib/tridarma-api-client";

export const metadata: Metadata = {
  title: "Edit Data Pengabdian | Sistem Informasi RPL",
};

type SearchParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;

async function EditGuard({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const session = await getSession();
  if (!session) redirect("/login");

  const idNum = Number.parseInt(first(sp.id) ?? "", 10);
  if (!Number.isFinite(idNum) || idNum <= 0) notFound();

  const detail = await apiGetKegiatanDetail(idNum);
  if (!detail || detail.jenis !== "pengabdian") notFound();

  if (!detail.bisa_diubah) redirect("/akses-ditolak");

  const penulis = detail.peserta
    .map((p) => p.nama)
    .filter(Boolean)
    .join("; ");

  return (
    <FormulirKegiatan
      key={`edit-${detail.id}`}
      awal={{
        id: detail.id,
        judul: detail.judul,
        tahun: detail.tahun,
        sumberDana: detail.sumber_dana,
        dana: detail.dana_nominal,
        penulis,
        skema: detail.skema,
      }}
      kembaliHref="/tridharma/pengabdian"
    />
  );
}

export default function EditPengabdianPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-[var(--color-text-secondary)]">Memuat formulir...</div>
      }
    >
      <EditGuard searchParams={searchParams} />
    </Suspense>
  );
}
