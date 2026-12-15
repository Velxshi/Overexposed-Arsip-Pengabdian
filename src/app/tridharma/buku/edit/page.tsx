import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";

import FormulirBuku from "@/components/Tridharma/Buku/FormulirBuku";
import { labelJenis } from "@/lib/buku-config";
import { getSession } from "@/lib/session";
import {
  apiGetBukuDetail,
} from "@/lib/tridarma-api-client";

export const metadata: Metadata = {
  title: "Edit Data Buku | Sistem Informasi RPL",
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

  const detail = await apiGetBukuDetail(idNum);
  if (!detail) notFound();
  if (!detail.bisa_diubah) redirect("/akses-ditolak");

  return (
    <FormulirBuku
      key={`edit-${detail.id}`}
      awal={{
        id: detail.id,
        judul: detail.judul,
        tahun: detail.tahun,
        penerbit: detail.penerbit ?? "",
        isbn: detail.isbn ?? "",
        jenis: detail.kategori ? labelJenis(detail.kategori) : "",
        penulis: detail.penulis ?? "",
        tempat_terbit: detail.tempat_terbit ?? "",
      }}
      kembaliHref="/tridharma/buku"
    />
  );
}

export default function EditBukuPage({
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
