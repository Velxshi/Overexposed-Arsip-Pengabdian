"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import FormulirKategoriArsip, {
  type FormKategoriArsipValues,
} from "@/components/Arsip/Kategori/FormulirKategoriArsip";
import { ResultFeedbackDialog } from "@/components/ui/action-dialog";

export default function Page() {
  const router = useRouter();
  const [feedback, setFeedback] = React.useState<{
    variant: "success" | "error";
    title: string;
    message: string;
  } | null>(null);

  async function handleSubmit(values: FormKategoriArsipValues) {
    const res = await fetch("/api/arsip/kategori", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kode: values.kode,
        nama: values.nama,
        retensi_aktif_tahun: values.retensiAktif,
        retensi_inaktif_tahun: values.retensiInaktif,
      }),
    });

    const data = (await res.json().catch(() => null)) as {
      message?: string;
    } | null;

    if (!res.ok) {
      const pesan = data?.message ?? `Gagal menyimpan kategori (status ${res.status}).`;
      throw new Error(pesan);
    }

    setFeedback({
      variant: "success",
      title: "Kategori berhasil disimpan.",
      message:
        data?.message ??
        `Kategori "${values.nama}" (${values.kode.toUpperCase()}) telah ditambahkan.`,
    });
  }

  function handleFeedbackClose() {
    const wasSuccess = feedback?.variant === "success";
    setFeedback(null);
    if (wasSuccess) {
      router.push("/arsip/kategori");
      router.refresh();
    }
  }

  return (
    <div className="flex flex-1 flex-col">
      <FormulirKategoriArsip
        onSubmit={handleSubmit}
        onCancel={() => {
          router.push("/arsip/kategori");
        }}
      />

      <ResultFeedbackDialog
        open={feedback !== null}
        variant={feedback?.variant ?? "success"}
        title={feedback?.title ?? ""}
        message={feedback?.message ?? ""}
        onClose={handleFeedbackClose}
      />
    </div>
  );
}
