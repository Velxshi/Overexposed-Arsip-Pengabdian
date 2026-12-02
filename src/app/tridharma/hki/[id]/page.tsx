import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { apiGetDaftarDosen, apiGetIprsDetail } from "@/lib/tridarma-api-client";
import { labelStatus } from "@/lib/hki-config";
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

  const [data, daftarDosen] = await Promise.all([apiGetIprsDetail(id), apiGetDaftarDosen()]);
  if (!data) notFound();
  const sinta = new Map(daftarDosen.map((d) => [d.id, d.sinta_id]));
  const kembali = hrefKembali("/tridharma/hki", await searchParams);

  return (
    <DetailTridharma
      kembaliHref={kembali}
      kembaliLabel="Kembali ke Daftar HKI"
      judul={data.judul}
      label={[data.tahun?.toString(), data.jenis]}
      sumber={data.sumber}
      info={[
        { label: "Tahun", value: data.tahun },
        { label: "Jenis HKI", value: data.jenis },
        { label: "Status", value: data.status ? labelStatus(data.status) : null },
        { label: "Nomor Permohonan", value: data.nomor_permohonan },
      ]}
      orangJudul="Pemegang dan Inventor"
      teksNama={[
        { label: "Pemegang", value: data.pemegang },
        { label: "Inventor", value: data.inventor },
      ]}
      orang={data.dosen.map((d) => {
        const sintaId = sinta.get(d.id);
        return {
          nama: d.nama ?? "Nama belum tersedia",
          sintaHref: sintaId ? profilSinta(sintaId, "iprs") : null,
        };
      })}
      aksi={
        data.bisa_diubah
          ? {
              id: data.id,
              editHref: `/tridharma/hki/edit?id=${data.id}`,
              endpoint: "/api/tridarma/iprs",
              entityLabel: "HKI",
            }
          : undefined
      }
    />
  );
}

export default function DetailHkiPage(props: Props) {
  return (
    <Suspense fallback={<DetailMemuat />}>
      <Isi {...props} />
    </Suspense>
  );
}
