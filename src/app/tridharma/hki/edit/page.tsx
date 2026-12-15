import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";

import FormulirHki from "@/components/Tridharma/Hki/FormulirHki";
import { getSession } from "@/lib/session";
import {
  apiGetIprsDetail,
  apiGetProfilDosen,
} from "@/lib/tridarma-api-client";

export const metadata: Metadata = {
  title: "Edit Data HKI | Sistem Informasi RPL",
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

  const [detail, profil] = await Promise.all([
    apiGetIprsDetail(idNum),
    session.dosen_id !== null
      ? apiGetProfilDosen(session.dosen_id)
      : Promise.resolve(null),
  ]);
  if (!detail) notFound();
  if (!detail.bisa_diubah) redirect("/akses-ditolak");

  return (
    <FormulirHki
      key={`edit-${detail.id}`}
      awal={{
        id: detail.id,
        judul: detail.judul,
        tahun: detail.tahun,
        jenis: detail.jenis ?? "",
        inventor: detail.inventor ?? "",
        pemegang: detail.pemegang ?? "",
        nomor_permohonan: detail.nomor_permohonan ?? "",
      }}
      programStudi={profil?.departemen ?? undefined}
      kembaliHref="/tridharma/hki"
    />
  );
}

export default function EditHkiPage({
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
