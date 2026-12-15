import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { getTridharmaPermissions } from "@/lib/rbac";
import {
  apiGetKegiatanDetail,
  apiGetOpsi,
  apiGetProfilDosen,
} from "@/lib/tridarma-api-client";
import FormulirPenelitian from "@/components/Tridharma/Penelitian/FormulirPenelitian";

type SearchParams = Record<string, string | string[] | undefined>;

const BASE_PATH = "/tridharma/penelitian";
const first = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;

async function FormGuard({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const session = await getSession();

  const idNum = Number.parseInt(first(sp.id) ?? "", 10);
  const id = Number.isFinite(idNum) && idNum > 0 ? idNum : undefined;
  const lihat = first(sp.lihat) === "1";

  const opsiRes = await apiGetOpsi({
    untuk: "kegiatan",
    jenis: "penelitian",
  });
  const opsiSkema = (opsiRes.skema ?? []).map((s) => s.value);

  if (id === undefined) {
    const perms = getTridharmaPermissions(session);
    if (!perms.isAuthenticated) redirect("/login");
    if (!perms.canCreate) redirect("/akses-ditolak");

    const profil =
      session?.dosen_id != null
        ? await apiGetProfilDosen(session.dosen_id)
        : null;

    return (
      <FormulirPenelitian
        key="create"
        ketua={{
          nama: profil?.nama ?? session?.name ?? "-",
          nip: session?.nip ?? null,
          role: perms.role,
        }}
        readOnly={false}
        opsiSkema={opsiSkema}
        backHref={BASE_PATH}
      />
    );
  }

  const detail = await apiGetKegiatanDetail(id);
  if (!detail || detail.jenis !== "penelitian") notFound();

  const readOnly = lihat || !detail.bisa_diubah;
  const ketuaRow = detail.peserta.find((p) => p.peran === "ketua") ?? null;
  const anggotaRows = detail.peserta
    .filter((p) => p.peran !== "ketua")
    .map((p) => ({
      tipe: p.dosen_id !== null ? ("Dosen" as const) : ("Mahasiswa" as const),
      nama: p.nama,
    }));
  const ketuaSendiri = ketuaRow?.nama === session?.name;

  return (
    <FormulirPenelitian
      key={`${readOnly ? "view" : "edit"}-${detail.id}`}
      ketua={{
        nama: ketuaRow?.nama ?? "-",
        nip: ketuaSendiri ? (session?.nip ?? null) : null,
        role: "Ketua Peneliti",
      }}
      awal={{
        id: detail.id,
        judul: detail.judul,
        tahun: detail.tahun,
        skema: detail.skema,
        sumberDana: detail.sumber_dana,
        dana: detail.dana_nominal,
        anggota: anggotaRows,
      }}
      readOnly={readOnly}
      opsiSkema={opsiSkema}
      backHref={BASE_PATH}
    />
  );
}

export default function FormulirPenelitianPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <div className="flex flex-col gap-4 pb-6">
      <Suspense
        fallback={
          <div className="mx-6 mt-4 h-[600px] animate-pulse rounded-xl bg-[var(--color-bg-surface)]" />
        }
      >
        <FormGuard searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
