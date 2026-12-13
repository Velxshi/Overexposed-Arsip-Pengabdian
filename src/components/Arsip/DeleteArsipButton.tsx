"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ResultFeedbackDialog } from "@/components/ui/action-dialog";
import ConfirmDeleteDialog from "./ConfirmDeletedialog";

export default function DeleteArsipButton({
  id,
  judul,
  redirectTo,
}: {
  id: string;
  judul: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    title: string;
    message: string;
  } | null>(null);

  async function onConfirm() {
    if (loading) return;
    setLoading(true);

    try {
      const res = await fetch(`/api/arsip/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = (await res.json().catch(() => null)) as {
        message?: string;
      } | null;

      setLoading(false);
      setOpen(false);

      if (!res.ok) {
        setFeedback({
          variant: "error",
          title: "Arsip gagal dihapus",
          message: data?.message ?? "Terjadi kesalahan saat menghapus arsip.",
        });
        return;
      }

      setFeedback({
        variant: "success",
        title: "Arsip berhasil dihapus",
        message: data?.message ?? `"${judul}" telah dihapus dari direktori.`,
      });
    } catch {
      setLoading(false);
      setOpen(false);
      setFeedback({
        variant: "error",
        title: "Arsip gagal dihapus",
        message: "Tidak dapat terhubung ke server. Coba lagi.",
      });
    }
  }

  function handleFeedbackClose() {
    const wasSuccess = feedback?.variant === "success";
    setFeedback(null);
    if (wasSuccess) {
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Hapus ${judul}`}
        onClick={() => setOpen(true)}
        className="size-9 text-[var(--color-danger-solid)] hover:bg-[var(--color-danger-bg)] sm:size-8"
      >
        <Trash2 className="size-4" aria-hidden="true" />
      </Button>

      <ConfirmDeleteDialog
        message={`Apakah Anda yakin untuk menghapus arsip "${judul}"?`}
        confirmLabel="Hapus"
        cancelLabel="Batal"
        open={open}
        loading={loading}
        onCancel={() => setOpen(false)}
        onConfirm={onConfirm}
      />

      <ResultFeedbackDialog
        open={feedback !== null}
        variant={feedback?.variant ?? "success"}
        title={feedback?.title ?? ""}
        message={feedback?.message ?? ""}
        onClose={handleFeedbackClose}
      />
    </>
  );
}
