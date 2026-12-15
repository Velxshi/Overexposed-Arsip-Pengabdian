"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  ExternalLink,
  X,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ResultFeedbackDialog } from "@/components/ui/action-dialog";

export type StatusValidasiArsip = "Pending" | "Diterima" | "Ditolak";
type KeputusanValidasi = "Diterima" | "Ditolak";

export interface ValidasiArsipActionsProps {
  id: number | string;
  judul: string;
  nomorArsip: string;
  nomorSurat?: string;
  linkBerkas?: string;
  statusSekarang: StatusValidasiArsip;
  catatanSekarang?: string | null;
  /** "compact" untuk baris tabel, "full" untuk halaman detail arsip */
  variant?: "compact" | "full";
}

function ValidasiArsipDialog({
  open,
  mode,
  judul,
  nomorArsip,
  nomorSurat,
  linkBerkas,
  catatan,
  error,
  loading,
  onChangeMode,
  onChangeCatatan,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  mode: KeputusanValidasi;
  judul: string;
  nomorArsip: string;
  nomorSurat?: string;
  linkBerkas?: string;
  catatan: string;
  error: string | null;
  loading: boolean;
  onChangeMode: (next: KeputusanValidasi) => void;
  onChangeCatatan: (value: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const titleId = useId();
  const noteId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const onCancelRef = useRef(onCancel);
  const loadingRef = useRef(loading);

  useEffect(() => {
    onCancelRef.current = onCancel;
    loadingRef.current = loading;
  });

  useEffect(() => {
    if (!open) return;

    if (mode === "Ditolak") {
      textareaRef.current?.focus();
    } else {
      cancelRef.current?.focus();
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !loadingRef.current) {
        onCancelRef.current();
      }
    }
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, mode]);

  if (!open || typeof document === "undefined") return null;

  const isTolak = mode === "Ditolak";

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4 font-(family-name:--font-plus-jakarta)"
      role="presentation"
    >
      <div
        className="anim-dialog-overlay-in fixed inset-0 bg-[#0b2a4c]/50 backdrop-blur-[2px] dark:bg-black/65"
        onClick={() => {
          if (!loading) onCancel();
        }}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="anim-dialog-panel-in relative my-auto flex w-full max-w-lg flex-col gap-5 whitespace-normal rounded-2xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[0_16px_48px_rgba(19,27,46,0.24)]"
      >
        {/* Header modal */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "flex size-11 shrink-0 items-center justify-center rounded-xl",
                isTolak
                  ? "bg-[var(--color-danger-bg)] text-[var(--color-danger-solid)]"
                  : "bg-[var(--color-success-bg)] text-[var(--color-success-text)]",
              )}
            >
              {isTolak ? (
                <XCircle className="size-6" aria-hidden />
              ) : (
                <CheckCircle2 className="size-6" aria-hidden />
              )}
            </span>
            <div>
              <h2
                id={titleId}
                className="text-lg font-bold leading-6 text-[var(--color-text-ink)]"
              >
                {isTolak ? "Tolak Validasi Arsip" : "Terima Validasi Arsip"}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                Keputusan validasi akan langsung diperbarui dan tercatat di log aktivitas.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            aria-label="Tutup dialog validasi"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-tint-primary)] hover:text-[var(--color-text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-strong)]/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        {/* Ringkasan arsip yang sedang divalidasi */}
        <div className="rounded-xl bg-[var(--color-tint-primary)] p-4">
          <p className="text-sm font-bold leading-5 text-[var(--color-text-ink)]">{judul}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--color-text-secondary)]">
            <span className="font-mono font-semibold text-[var(--color-primary-strong)]">
              {nomorArsip}
            </span>
            {nomorSurat && nomorSurat !== nomorArsip && (
              <span>No. Surat: {nomorSurat}</span>
            )}
          </div>
          {linkBerkas && (
            <a
              href={linkBerkas}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary-strong)] underline hover:text-[var(--color-primary)]"
            >
              <ExternalLink className="size-3.5" aria-hidden />
              Periksa Berkas Digital
            </a>
          )}
        </div>

        {/* Pilihan keputusan (bisa ganti antara Diterima / Ditolak di dalam modal) */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-bold uppercase tracking-[0.5px] text-[var(--color-text-secondary)]">
            Keputusan Validasi
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={() => onChangeMode("Diterima")}
              aria-pressed={!isTolak}
              className={cn(
                "flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-strong)]/40 disabled:cursor-not-allowed disabled:opacity-60",
                !isTolak
                  ? "border-[var(--color-success-text)] bg-[var(--color-success-bg)] text-[var(--color-success-text)]"
                  : "border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-tint-primary)]",
              )}
            >
              <CheckCircle2 className="size-4" aria-hidden />
              Terima Arsip
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => onChangeMode("Ditolak")}
              aria-pressed={isTolak}
              className={cn(
                "flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-danger-solid)]/40 disabled:cursor-not-allowed disabled:opacity-60",
                isTolak
                  ? "border-[var(--color-danger-solid)] bg-[var(--color-danger-bg)] text-[var(--color-danger-solid)]"
                  : "border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-tint-primary)]",
              )}
            >
              <XCircle className="size-4" aria-hidden />
              Tolak Arsip
            </button>
          </div>
        </div>

        {/* Catatan validasi */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={noteId}
            className="text-xs font-bold uppercase tracking-[0.5px] text-[var(--color-text-secondary)]"
          >
            {isTolak ? (
              <>
                Catatan Penolakan <span className="text-[var(--color-danger-solid)]">*</span>
              </>
            ) : (
              "Catatan Validasi (Opsional)"
            )}
          </label>
          <textarea
            ref={textareaRef}
            id={noteId}
            rows={3}
            value={catatan}
            disabled={loading}
            onChange={(e) => onChangeCatatan(e.target.value)}
            placeholder={
              isTolak
                ? "Tuliskan alasan penolakan atau perbaikan yang perlu dilakukan staf..."
                : "Tambahkan catatan singkat jika diperlukan..."
            }
            className={cn(
              "w-full rounded-lg border bg-[var(--color-tint-primary)] px-3.5 py-2.5 text-sm text-[var(--color-text-ink)] placeholder:text-[var(--color-text-muted)] outline-none transition-colors focus-visible:ring-2",
              error
                ? "border-[var(--color-danger-solid)] focus-visible:ring-[var(--color-danger-solid)]/30"
                : "border-[var(--color-border-strong)] focus-visible:border-[var(--color-primary-strong)] focus-visible:ring-[var(--color-primary-strong)]/30",
            )}
          />
          {error && (
            <p role="alert" className="text-xs font-semibold text-[var(--color-danger-solid)]">
              {error}
            </p>
          )}
        </div>

        {/* Tombol aksi */}
        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-tint-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-text-ink)] transition-colors hover:bg-[var(--color-tint-secondary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-strong)]/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={cn(
              "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60",
              isTolak
                ? "bg-[var(--color-danger-solid)] hover:bg-[#93000a] focus-visible:ring-[var(--color-danger-solid)]/40 dark:hover:bg-[#fca5a5]"
                : "bg-[var(--color-success-text)] hover:opacity-90 focus-visible:ring-[var(--color-success-text)]/40",
            )}
          >
            {loading
              ? "Menyimpan..."
              : isTolak
                ? "Konfirmasi Tolak"
                : "Konfirmasi Terima"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default function ValidasiArsipActions({
  id,
  judul,
  nomorArsip,
  nomorSurat,
  linkBerkas,
  statusSekarang,
  catatanSekarang,
  variant = "compact",
}: ValidasiArsipActionsProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<KeputusanValidasi>("Diterima");
  const [catatan, setCatatan] = useState(catatanSekarang ?? "");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    title: string;
    message: string;
  } | null>(null);

  function openDialog(targetMode: KeputusanValidasi) {
    setMode(targetMode);
    setCatatan(
      targetMode === "Ditolak" ? (catatanSekarang ?? "") : "",
    );
    setError(null);
    setOpen(true);
  }

  function handleChangeMode(nextMode: KeputusanValidasi) {
    setMode(nextMode);
    setError(null);
  }

  async function handleConfirm() {
    if (loading) return;

    const trimmedCatatan = catatan.trim();
    if (mode === "Ditolak" && !trimmedCatatan) {
      setError("Catatan penolakan wajib diisi saat arsip ditolak.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/arsip/${encodeURIComponent(String(id))}/validasi`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status_validasi: mode,
          catatan_validasi: trimmedCatatan || null,
        }),
      });

      const body = (await res.json().catch(() => null)) as {
        message?: string;
      } | null;

      if (!res.ok) {
        const msg = body?.message ?? "Gagal memvalidasi arsip.";
        setError(msg);
        setLoading(false);
        setFeedback({
          variant: "error",
          title: "Validasi arsip gagal",
          message: msg,
        });
        return;
      }

      setOpen(false);
      setLoading(false);
      setFeedback({
        variant: "success",
        title:
          mode === "Diterima"
            ? "Arsip berhasil diterima"
            : "Arsip berhasil ditolak",
        message: body?.message ?? `"${judul}" telah diperbarui.`,
      });
    } catch {
      const msg = "Tidak dapat terhubung ke server. Silakan coba lagi.";
      setError(msg);
      setLoading(false);
      setFeedback({
        variant: "error",
        title: "Validasi arsip gagal",
        message: msg,
      });
    }
  }

  const showTerima = statusSekarang !== "Diterima";
  const showTolak = statusSekarang !== "Ditolak";

  return (
    <>
      {variant === "full" ? (
        <div className="flex flex-wrap items-center gap-2">
          {showTerima && (
            <button
              type="button"
              onClick={() => openDialog("Diterima")}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[var(--color-success-text)] px-4 py-2 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-success-text)]/40"
            >
              <Check className="size-4" aria-hidden />
              Terima Arsip
            </button>
          )}
          {showTolak && (
            <button
              type="button"
              onClick={() => openDialog("Ditolak")}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[var(--color-danger-solid)] px-4 py-2 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm transition-colors hover:bg-[#93000a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-danger-solid)]/40 dark:hover:bg-[#fca5a5]"
            >
              <X className="size-4" aria-hidden />
              Tolak Arsip
            </button>
          )}
        </div>
      ) : (
        <>
          {showTerima && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Terima arsip ${judul}`}
              title="Terima arsip"
              onClick={() => openDialog("Diterima")}
              className="size-[27px] text-[var(--color-success-text)] hover:bg-[var(--color-success-bg)] hover:text-[var(--color-success-text)]"
            >
              <Check className="size-4" aria-hidden />
            </Button>
          )}
          {showTolak && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Tolak arsip ${judul}`}
              title="Tolak arsip"
              onClick={() => openDialog("Ditolak")}
              className="size-[27px] text-[var(--color-danger-solid)] hover:bg-[var(--color-danger-bg)] hover:text-[var(--color-danger-solid)]"
            >
              <X className="size-4" aria-hidden />
            </Button>
          )}
        </>
      )}

      <ValidasiArsipDialog
        open={open}
        mode={mode}
        judul={judul}
        nomorArsip={nomorArsip}
        nomorSurat={nomorSurat}
        linkBerkas={linkBerkas}
        catatan={catatan}
        error={error}
        loading={loading}
        onChangeMode={handleChangeMode}
        onChangeCatatan={(val) => {
          setCatatan(val);
          if (error) setError(null);
        }}
        onConfirm={handleConfirm}
        onCancel={() => {
          if (!loading) setOpen(false);
        }}
      />

      <ResultFeedbackDialog
        open={feedback !== null}
        variant={feedback?.variant ?? "success"}
        title={feedback?.title ?? ""}
        message={feedback?.message ?? ""}
        onClose={() => {
          const wasSuccess = feedback?.variant === "success";
          setFeedback(null);
          if (wasSuccess) router.refresh();
        }}
      />
    </>
  );
}
