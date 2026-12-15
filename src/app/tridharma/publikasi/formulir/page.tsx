import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { getTridharmaPermissions } from "@/lib/rbac";
import {
  apiGetProfilDosen,
  apiGetPublikasiDetail,
} from "@/lib/tridarma-api-client";
import FormulirPublikasi from "@/components/Tridharma/Publikasi/FormulirPublikasi";

type SearchParams = Record<string, string | string[] | undefined>;

async function FormGuard({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const session = await getSession();
  const perms = getTridharmaPermissions(session);
  if (!perms.isAuthenticated) redirect("/login");
  if (!perms.canCreate) redirect("/akses-ditolak");

  const profil =
    session?.dosen_id != null
      ? await apiGetProfilDosen(session.dosen_id)
      : null;
  const ketua = {
    nama: profil?.nama ?? session?.name ?? "-",
    nip: session?.nip ?? null,
    role: perms.role,
  };

  const idRaw = Array.isArray(sp.id) ? sp.id[0] : sp.id;
  if (idRaw === undefined) return <FormulirPublikasi key="create" ketua={ketua} />;

  const id = Number.parseInt(idRaw, 10);
  if (!Number.isFinite(id) || id <= 0) notFound();

  const detail = await apiGetPublikasiDetail(id);
  if (!detail) notFound();
  if (!detail.bisa_diubah) redirect("/akses-ditolak");

  return (
    <FormulirPublikasi
      key={`edit-${detail.id}`}
      ketua={ketua}
      awal={{
        id: detail.id,
        judul: detail.judul,
        tahun: detail.tahun,
        jurnal: detail.jurnal ?? "",
        jenis: detail.jenis ?? "",
        kuartil: detail.kuartil ?? "",
        akreditasi: detail.akreditasi ?? "",
        penerbit: detail.penerbit ?? "",
        link: detail.link ?? "",
        sitasi: detail.sitasi,
        doi: detail.doi ?? "",
        penulis: detail.penulis ?? "",
      }}
    />
  );
}

export default function FormulirPublikasiPage({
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
