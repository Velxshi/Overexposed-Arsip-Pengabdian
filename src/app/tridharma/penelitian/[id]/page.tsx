import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { apiGetDaftarDosen, apiGetKegiatanDetail, formatRupiah } from "@/lib/tridarma-api-client";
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

  const [data, daftarDosen] = await Promise.all([apiGetKegiatanDetail(id), apiGetDaftarDosen()]);
  if (!data || data.jenis !== "penelitian") notFound();
  const sinta = new Map(daftarDosen.map((d) => [d.id, d.sinta_id]));
  const kembali = hrefKembali("/tridharma/penelitian", await searchParams);

  return (
    <DetailTridharma
      kembaliHref={kembali}
      kembaliLabel="Kembali ke Daftar Penelitian"
      judul={data.judul}
      label={[data.tahun?.toString(), data.skema]}
      sumber={data.sumber}
      info={[
        { label: "Tahun", value: data.tahun },
        { label: "Skema", value: data.skema },
        { label: "Dana", value: formatRupiah(data.dana_nominal) },
        { label: "Sumber Dana", value: data.sumber_dana },
      ]}
      orangJudul="Tim Penelitian"
      orang={data.peserta.map((p) => {
        const sintaId = p.dosen_id === null ? null : sinta.get(p.dosen_id);
        return {
          nama: p.nama,
          keterangan: p.peran === "ketua" ? "Ketua" : "Anggota",
          sintaHref: sintaId ? profilSinta(sintaId, "researches") : null,
        };
      })}
      aksi={
        data.bisa_diubah
          ? {
              id: data.id,
              editHref: `/tridharma/penelitian/formulir?id=${data.id}`,
              endpoint: "/api/tridarma/kegiatan",
              entityLabel: "penelitian",
            }
          : undefined
      }
    />
  );
}

export default function DetailPenelitianPage(props: Props) {
  return (
    <Suspense fallback={<DetailMemuat />}>
      <Isi {...props} />
    </Suspense>
  );
}
