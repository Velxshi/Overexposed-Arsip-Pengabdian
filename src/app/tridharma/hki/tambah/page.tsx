import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";

import FormulirHki from "@/components/Tridharma/Hki/FormulirHki";
import { getTridharmaPermissions } from "@/lib/rbac";
import { getSession } from "@/lib/session";
import { apiGetProfilDosen } from "@/lib/tridarma-api-client";

export const metadata: Metadata = {
  title: "Formulir Data HKI | Sistem Informasi RPL",
};

async function KontenTambahHki() {
  const session = await getSession();

  if (!session || !getTridharmaPermissions(session).canCreate) {
    redirect("/akses-ditolak");
  }

  if (session.dosen_id === null) {
    return (
      <div className="mx-auto w-full max-w-[1280px] p-8">
        <section className="rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 text-sm text-[var(--color-text-secondary)] shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          Akun ini belum terhubung ke data dosen. Isi SINTA ID terlebih dahulu
          agar data HKI bisa ditambahkan.
        </section>
      </div>
    );
  }

  const dosenId = session.dosen_id;
  const profil = await apiGetProfilDosen(dosenId);

  return (
    <FormulirHki
      namaSaya={profil?.nama ?? session.name}
      programStudi={profil?.departemen ?? undefined}
      draftKey={`draf-hki:${session.sub}`}
    />
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-[var(--color-text-secondary)]">Memuat formulir...</div>
      }
    >
      <KontenTambahHki />
    </Suspense>
  );
}
