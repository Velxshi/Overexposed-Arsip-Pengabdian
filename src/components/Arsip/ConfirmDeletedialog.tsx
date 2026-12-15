"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { CircleAlert, Loader2 } from "lucide-react";

import { useAnimatedMount } from "@/components/ui/action-dialog";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function ConfirmDeleteDialog({
  open,
  message = "Apakah Anda yakin untuk menghapus berkas ini?",
  confirmLabel = "Hapus",
  cancelLabel = "Batal",
  loading = false,
  onConfirm,
  onCancel,
}: Props) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const onCancelRef = useRef(onCancel);
  const loadingRef = useRef(loading);
  const { mounted, closing } = useAnimatedMount(open);

  useEffect(() => {
    onCancelRef.current = onCancel;
    loadingRef.current = loading;
  });

  useEffect(() => {
    if (!open) return;

    cancelRef.current?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !loadingRef.current) onCancelRef.current();
    }
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4 font-(family-name:--font-plus-jakarta)"
      role="presentation"
    >
      <div
        className={cn(
          "fixed inset-0 bg-[#0b2a4c]/50 backdrop-blur-[2px] dark:bg-black/65",
          closing ? "anim-dialog-overlay-out" : "anim-dialog-overlay-in",
        )}
        onClick={() => {
          if (!loading) onCancel();
        }}
        aria-hidden="true"
      />

      <div
        role="alertdialog"
        aria-modal="true"
        aria-describedby="confirm-delete-message"
        className={cn(
          "relative my-auto flex w-full max-w-md flex-col items-center gap-5 whitespace-normal rounded-2xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-6 pb-6 pt-7 shadow-[0_16px_48px_rgba(11,42,76,0.24)]",
          closing ? "anim-dialog-panel-out" : "anim-dialog-panel-in",
        )}
      >
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-danger-bg)] text-[var(--color-danger-solid)]">
          <CircleAlert className="size-8" strokeWidth={2} aria-hidden="true" />
        </span>

        <p
          id="confirm-delete-message"
          className="w-full wrap-break-word text-center text-base font-semibold leading-6 text-[var(--color-text-ink)]"
        >
          {message}
        </p>

        <div className="grid w-full grid-cols-2 gap-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--color-text-ink)] transition-colors hover:bg-[var(--color-tint-neutral)] disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--color-danger-solid)] px-4 py-2.5 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm transition-colors hover:bg-[#93000a] dark:hover:bg-[#fca5a5] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Menghapus...
              </>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
