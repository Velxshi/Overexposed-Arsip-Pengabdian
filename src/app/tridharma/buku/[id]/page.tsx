import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { apiGetBukuDetail, apiGetDaftarDosen } from "@/lib/tridarma-api-client";
import {
  DetailMemuat,
  DetailTridharma,
  hrefKembali,
  idDariPath,
  profilSinta,
} from "@/components/Tridharma/Detail/DetailTridharma";
import type { TridharmaSearchParams } from "@/components/Tridharma/TridharmaPageComponents";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<TridharmaSearchParams>;
};

async function Isi({ params, searchParams }: Props) {
  await connection();
  const id = idDariPath((await params).id);
  if (id === null) notFound();

  const [data, daftarDosen] = await Promise.all([apiGetBukuDetail(id), apiGetDaftarDosen()]);
  if (!data) notFound();
  const sinta = new Map(daftarDosen.map((d) => [d.id, d.sinta_id]));
  const kembali = hrefKembali("/tridharma/buku", await searchParams);

  return (
    <DetailTridharma
      kembaliHref={kembali}
      kembaliLabel="Kembali ke Daftar Buku"
      judul={data.judul}
      label={[data.tahun?.toString(), data.kategori]}
      sumber={data.sumber}
      info={[
        { label: "Tahun", value: data.tahun },
        { label: "Kategori", value: data.kategori },
        { label: "Penerbit", value: data.penerbit },
        { label: "Tempat Terbit", value: data.tempat_terbit },
        { label: "ISBN", value: data.isbn },
      ]}
      orangJudul="Penulis"
      teksNama={[{ label: "Nama penulis", value: data.penulis }]}
      orang={data.dosen.map((d) => {
        const sintaId = sinta.get(d.id);
        return {
          nama: d.nama ?? "Nama belum tersedia",
          sintaHref: sintaId ? profilSinta(sintaId, "books") : null,
        };
      })}
      aksi={
        data.bisa_diubah
          ? {
              id: data.id,
              editHref: `/tridharma/buku/edit?id=${data.id}`,
              endpoint: "/api/tridarma/buku",
              entityLabel: "buku",
            }
          : undefined
      }
    />
  );
}

export default function DetailBukuPage(props: Props) {
  return (
    <Suspense fallback={<DetailMemuat />}>
      <Isi {...props} />
    </Suspense>
  );
}
