import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { GET as getProfilRoute } from "@/app/api/profil/route";
import ProfilClient, {
  type ProfilData,
} from "@/components/Profil/ProfilClient";
import { getProfilPermissions } from "@/lib/rbac";
import { getSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Profil Saya | Sistem Informasi RPL",
  description:
    "Informasi akun SSO SACIBIRU dan pengaturan SINTA ID pengguna Sistem Informasi RPL.",
};

async function ProfilContent() {
  await connection();

  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const perms = getProfilPermissions(session);
  const res = await getProfilRoute();

  if (res.status === 401) {
    redirect("/login");
  }

  if (!res.ok) {
    return (
      <div className="mx-auto w-full max-w-[1040px] px-4 py-6 sm:px-6">
        <section
          role="alert"
          className="rounded-2xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 text-sm text-[var(--color-danger-solid)] shadow-[0_1px_3px_rgba(11,42,76,0.06)]"
        >
          Gagal memuat data profil. Muat ulang halaman untuk mencoba lagi.
        </section>
      </div>
    );
  }

  const body = (await res.json()) as { data: ProfilData };

  return (
    <ProfilClient
      profil={body.data}
      canEditSintaId={perms.canEditSintaId}
    />
  );
}

function ProfilSkeleton() {
  return (
    <div
      role="status"
      className="mx-auto flex w-full max-w-[1040px] flex-col gap-6 px-4 py-6 sm:px-6"
    >
      <span className="sr-only">Memuat profil pengguna...</span>
      <div className="h-[196px] animate-pulse rounded-2xl bg-[var(--color-bg-surface)] motion-reduce:animate-none" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-[300px] animate-pulse rounded-2xl bg-[var(--color-bg-surface)] motion-reduce:animate-none lg:col-span-6" />
        <div className="h-[300px] animate-pulse rounded-2xl bg-[var(--color-bg-surface)] motion-reduce:animate-none lg:col-span-6" />
      </div>
    </div>
  );
}

export default function ProfilPage() {
  return (
    <Suspense fallback={<ProfilSkeleton />}>
      <ProfilContent />
    </Suspense>
  );
}
