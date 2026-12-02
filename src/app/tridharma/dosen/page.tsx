import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { getArsipPermissions, getSinkronPermissions } from "@/lib/rbac";
import { getSession } from "@/lib/session";
import { bisaSinkronLagiPada } from "@/lib/sinkron";
import { daftarDosen } from "@/lib/tridarma-data";
import PanelDosen, { type BarisDosen } from "@/components/Tridharma/Dosen/PanelDosen";
import {
  firstParam,
  toPositiveInt,
  type TridharmaSearchParams,
} from "@/components/Tridharma/TridharmaPageComponents";

const PAGE_SIZE = 10;

const formatWaktu = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  dateStyle: "medium",
  timeStyle: "short",
});

async function ambilDosen(page: number) {
  try {
    return await daftarDosen({ page, pageSize: PAGE_SIZE });
  } catch (error) {
    console.error("Halaman Dosen:", error);
    return null;
  }
}

async function DosenContent({ searchParams }: { searchParams: Promise<TridharmaSearchParams> }) {
  await connection();

  // proxy.ts sudah menjaga rute ini; dicek lagi supaya halaman tidak bergantung pada satu lapisan.
  const session = await getSession();
  if (!session) redirect("/login");
  if (!getArsipPermissions(session).canViewDaftarDosen) redirect("/akses-ditolak");

  const sp = await searchParams;
  const page = toPositiveInt(firstParam(sp.page)) ?? 1;
  const hasil = await ambilDosen(page);
  // Nomor halaman di luar jangkauan jangan sampai terbaca sebagai "belum ada dosen".
  if (hasil && hasil.total > 0 && hasil.items.length === 0) redirect("/tridharma/dosen");
  const sekarang = new Date();

  const baris: BarisDosen[] = (hasil?.items ?? []).map((d) => {
    const bisaLagi = bisaSinkronLagiPada(d.sync_status, d.last_synced_at, sekarang);
    return {
      id: d.id,
      sinta_id: d.sinta_id,
      nama: d.nama,
      sync_status: d.sync_status,
      terakhir: d.last_synced_at ? formatWaktu.format(d.last_synced_at) : null,
      bisaLagi: bisaLagi ? formatWaktu.format(bisaLagi) : null,
    };
  });

  const total = hasil?.total ?? 0;
  const nomorAwal = (page - 1) * PAGE_SIZE + 1;

  return (
    <PanelDosen
      baris={baris}
      bolehSinkron={getSinkronPermissions(session).canSyncAny}
      nomorAwal={nomorAwal}
      halaman={{
        page,
        totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
        from: baris.length ? nomorAwal : 0,
        to: baris.length ? nomorAwal + baris.length - 1 : 0,
        total,
      }}
      galat={hasil ? undefined : "Gagal memuat daftar dosen. Muat ulang halaman untuk mencoba lagi."}
    />
  );
}

function DosenSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Memuat daftar dosen...</span>
      <div className="h-[112px] animate-pulse rounded-xl bg-[var(--color-bg-surface)] motion-reduce:animate-none" />
      <div className="h-[320px] animate-pulse rounded-xl bg-[var(--color-bg-surface)] motion-reduce:animate-none" />
    </div>
  );
}

export default function TridharmaDosenPage({
  searchParams,
}: {
  searchParams: Promise<TridharmaSearchParams>;
}) {
  return (
    <div className="flex flex-col gap-4 px-6 pb-6 pt-4">
      <header>
        <h1 className="font-heading text-[28px] font-bold leading-9 tracking-[-0.7px] text-[var(--color-text-ink)]">
          Data Dosen
        </h1>
        <p className="mt-1 text-sm leading-5 text-[var(--color-text-secondary)]">
          Dosen yang sudah mengisi SINTA ID, beserta status penarikan datanya.
        </p>
      </header>
      <Suspense fallback={<DosenSkeleton />}>
        <DosenContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
