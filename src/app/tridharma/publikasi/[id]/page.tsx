import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { apiGetPublikasiDetail } from "@/lib/tridarma-api-client";
import {
  DetailMemuat,
  DetailTridharma,
  hrefKembali,
  idDariPath,
  linkAman,
  type TautanDetail,
} from "@/components/Tridharma/Detail/DetailTridharma";
import type { TridharmaSearchParams } from "@/components/Tridharma/TridharmaPageComponents";

const NAMA_SUMBER: Record<string, string> = {
  sinta_scopus: "Scopus",
  sinta_garuda: "Garuda",
  sinta_googlescholar: "Google Scholar",
  sinta_rama: "RAMA",
};

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<TridharmaSearchParams>;
};

async function Isi({ params, searchParams }: Props) {
  await connection();
  const id = idDariPath((await params).id);
  if (id === null) notFound();

  const data = await apiGetPublikasiDetail(id);
  if (!data) notFound();

  // Satu tombol per alamat: tautan utama dan tautan tiap sumber sering sama.
  const tautan = new Map<string, TautanDetail>();
  for (const t of data.tautan ?? []) {
    const href = linkAman(t.link_sumber);
    if (href) tautan.set(href, { href, label: `Buka di ${NAMA_SUMBER[t.source] ?? "sumber"}` });
  }
  const utama = linkAman(data.link);
  if (utama && !tautan.has(utama)) tautan.set(utama, { href: utama, label: "Buka publikasi" });
  const kembali = hrefKembali("/tridharma/publikasi", await searchParams);

  return (
    <DetailTridharma
      kembaliHref={kembali}
      kembaliLabel="Kembali ke Daftar Publikasi"
      judul={data.judul}
      label={[data.tahun?.toString(), data.jenis, data.kuartil, data.akreditasi]}
      sumber={data.sumber}
      info={[
        { label: "Tahun", value: data.tahun },
        { label: "Jenis", value: data.jenis },
        { label: "Jurnal", value: data.jurnal, lebar: true },
        { label: "Penerbit", value: data.penerbit },
        { label: "DOI", value: data.doi },
        { label: "Kuartil", value: data.kuartil },
        { label: "Akreditasi", value: data.akreditasi },
        { label: "Sitasi", value: data.sitasi.toLocaleString("id-ID") },
      ]}
      orangJudul="Penulis"
      teksNama={[{ label: "Nama penulis", value: data.penulis }]}
      orang={data.dosen.map((d) => ({ nama: d.nama ?? "Nama belum tersedia" }))}
      tautan={[...tautan.values()]}
      aksi={
        data.bisa_diubah
          ? {
              id: data.id,
              editHref: `/tridharma/publikasi/formulir?id=${data.id}`,
              endpoint: "/api/tridarma/publikasi",
              entityLabel: "publikasi",
            }
          : undefined
      }
    />
  );
}

export default function DetailPublikasiPage(props: Props) {
  return (
    <Suspense fallback={<DetailMemuat />}>
      <Isi {...props} />
    </Suspense>
  );
}
