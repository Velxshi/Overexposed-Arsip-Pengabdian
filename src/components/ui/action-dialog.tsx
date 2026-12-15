"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { CircleAlert, CircleCheck, HelpCircle, Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

const EXIT_MS = 150;

export function useAnimatedMount(open: boolean) {
  const [lingering, setLingering] = React.useState(false);
  const [prevOpen, setPrevOpen] = React.useState(open);

  if (open !== prevOpen) {
    setPrevOpen(open);
    setLingering(!open);
  }

  React.useEffect(() => {
    if (!lingering) return;
    const timer = window.setTimeout(() => setLingering(false), EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [lingering]);

  return { mounted: open || lingering, closing: !open && lingering };
}

export interface ConfirmActionDialogProps {
  open: boolean;
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  variant?: "primary" | "danger";
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmActionDialog({
  open,
  title = "Simpan perubahan data?",
  description = "Pastikan perubahan yang Anda masukkan sudah benar sebelum disimpan.",
  confirmLabel = "Ya, Simpan",
  cancelLabel = "Batal",
  loading = false,
  variant = "primary",
  onConfirm,
  onCancel,
}: ConfirmActionDialogProps) {
  const titleId = React.useId();
  const descId = React.useId();
  const cancelRef = React.useRef<HTMLButtonElement>(null);
  const onCancelRef = React.useRef(onCancel);
  const loadingRef = React.useRef(loading);
  const { mounted, closing } = useAnimatedMount(open);
  const [snapshot, setSnapshot] = React.useState({
    title,
    description,
    confirmLabel,
    cancelLabel,
    variant,
  });

  // Bekukan konten saat open=true agar animasi tutup (150ms) tidak berubah saat state parent di-reset.
  if (
    open &&
    (snapshot.title !== title ||
      snapshot.description !== description ||
      snapshot.confirmLabel !== confirmLabel ||
      snapshot.cancelLabel !== cancelLabel ||
      snapshot.variant !== variant)
  ) {
    setSnapshot({ title, description, confirmLabel, cancelLabel, variant });
  }

  const shown = open
    ? { title, description, confirmLabel, cancelLabel, variant }
    : snapshot;

  React.useEffect(() => {
    onCancelRef.current = onCancel;
    loadingRef.current = loading;
  });

  React.useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !loadingRef.current) {
        onCancelRef.current();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (!mounted || typeof document === "undefined") return null;

  const isDanger = shown.variant === "danger";

  return createPortal(
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4"
    >
      <div
        aria-hidden="true"
        onClick={() => {
          if (!loading) onCancel();
        }}
        className={cn(
          "fixed inset-0 bg-[#0b2a4c]/50 backdrop-blur-[2px] dark:bg-black/65",
          closing ? "anim-dialog-overlay-out" : "anim-dialog-overlay-in",
        )}
      />

      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className={cn(
          "relative my-auto flex w-full max-w-md flex-col items-center gap-4 whitespace-normal rounded-2xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-6 py-6 text-center shadow-[0_16px_48px_rgba(11,42,76,0.22)]",
          closing ? "anim-dialog-panel-out" : "anim-dialog-panel-in",
        )}
      >
        <span
          className={cn(
            "flex size-13 shrink-0 items-center justify-center rounded-2xl",
            isDanger
              ? "bg-[var(--color-danger-bg)] text-[var(--color-danger-solid)]"
              : "bg-[var(--color-tint-secondary)] text-[var(--color-primary-strong)]",
          )}
        >
          {isDanger ? (
            <CircleAlert className="size-7" aria-hidden="true" />
          ) : (
            <HelpCircle className="size-7" aria-hidden="true" />
          )}
        </span>

        <div className="w-full">
          <h2
            id={titleId}
            className="font-[family-name:var(--font-lexend)] text-lg font-bold leading-6 text-[var(--color-text-ink)]"
          >
            {shown.title}
          </h2>
          <p
            id={descId}
            className="mt-2 wrap-break-word text-sm leading-5 text-[var(--color-text-secondary)]"
          >
            {shown.description}
          </p>
        </div>

        <div className="mt-1 grid w-full grid-cols-2 gap-3">
          <button
            ref={cancelRef}
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--color-text-ink)] transition-colors hover:bg-[var(--color-tint-neutral)] disabled:opacity-60"
          >
            {shown.cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={cn(
              "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm transition-colors disabled:opacity-60",
              isDanger
                ? "bg-[var(--color-danger-solid)] hover:bg-[#93000a] dark:hover:bg-[#fca5a5]"
                : "bg-[var(--color-primary-strong)] hover:bg-[var(--color-primary)]",
            )}
          >
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Memproses...
              </>
            ) : (
              shown.confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export interface ResultFeedbackDialogProps {
  open: boolean;
  variant: "success" | "error";
  title: string;
  message: string;
  confirmLabel?: string;
  /** Otomatis menutup dialog sukses setelah durasi ini (ms). Biarkan kosong untuk manual. */
  autoCloseMs?: number;
  onClose: () => void;
}

export function ResultFeedbackDialog({
  open,
  variant,
  title,
  message,
  confirmLabel,
  autoCloseMs,
  onClose,
}: ResultFeedbackDialogProps) {
  const titleId = React.useId();
  const descId = React.useId();
  const actionRef = React.useRef<HTMLButtonElement>(null);
  const onCloseRef = React.useRef(onClose);
  const handledRef = React.useRef(false);
  const { mounted, closing } = useAnimatedMount(open);
  const [snapshot, setSnapshot] = React.useState({
    variant,
    title,
    message,
    confirmLabel,
  });

  if (
    open &&
    (snapshot.variant !== variant ||
      snapshot.title !== title ||
      snapshot.message !== message ||
      snapshot.confirmLabel !== confirmLabel)
  ) {
    setSnapshot({ variant, title, message, confirmLabel });
  }

  const shown = open ? { variant, title, message, confirmLabel } : snapshot;

  React.useEffect(() => {
    onCloseRef.current = onClose;
  });

  const triggerClose = React.useCallback(() => {
    if (handledRef.current) return;
    handledRef.current = true;
    onCloseRef.current();
  }, []);

  React.useEffect(() => {
    if (!open) {
      handledRef.current = false;
      return;
    }

    actionRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        triggerClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    const effectiveAutoClose =
      autoCloseMs ?? (variant === "success" ? 1150 : undefined);
    const timer =
      effectiveAutoClose !== undefined
        ? window.setTimeout(triggerClose, effectiveAutoClose)
        : undefined;

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [open, variant, autoCloseMs, triggerClose]);

  if (!mounted || typeof document === "undefined") return null;

  const isSuccess = shown.variant === "success";
  const labelTombol = shown.confirmLabel ?? (isSuccess ? "OK" : "Tutup");

  return createPortal(
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4"
    >
      <div
        aria-hidden="true"
        onClick={triggerClose}
        className={cn(
          "fixed inset-0 bg-[#0b2a4c]/50 backdrop-blur-[2px] dark:bg-black/65",
          closing ? "anim-dialog-overlay-out" : "anim-dialog-overlay-in",
        )}
      />

      <div
        role={isSuccess ? "dialog" : "alertdialog"}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className={cn(
          "relative my-auto flex w-full max-w-sm flex-col items-center gap-4 whitespace-normal rounded-2xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-6 py-6 text-center shadow-[0_16px_48px_rgba(11,42,76,0.22)]",
          closing ? "anim-dialog-panel-out" : "anim-dialog-panel-in",
        )}
      >
        <span
          className={cn(
            "flex size-13 shrink-0 items-center justify-center rounded-2xl",
            isSuccess
              ? "bg-[var(--color-success-bg)] text-[var(--color-success-text)]"
              : "bg-[var(--color-danger-bg)] text-[var(--color-danger-solid)]",
          )}
        >
          {isSuccess ? (
            <CircleCheck className="size-7" aria-hidden="true" />
          ) : (
            <CircleAlert className="size-7" aria-hidden="true" />
          )}
        </span>

        <div
          role={isSuccess ? "status" : "alert"}
          className="w-full"
        >
          <h2
            id={titleId}
            className="font-[family-name:var(--font-lexend)] text-lg font-bold leading-6 text-[var(--color-text-ink)]"
          >
            {shown.title}
          </h2>
          <p
            id={descId}
            className="mt-1.5 wrap-break-word text-sm leading-5 text-[var(--color-text-secondary)]"
          >
            {shown.message}
          </p>
        </div>

        <button
          ref={actionRef}
          type="button"
          onClick={triggerClose}
          className={cn(
            "mt-1 inline-flex min-h-11 w-full items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm transition-colors",
            isSuccess
              ? "bg-[var(--color-primary-strong)] hover:bg-[var(--color-primary)]"
              : "bg-[var(--color-danger-solid)] hover:bg-[#93000a] dark:hover:bg-[#fca5a5]",
          )}
        >
          {labelTombol}
        </button>
      </div>
    </div>,
    document.body,
  );
}
