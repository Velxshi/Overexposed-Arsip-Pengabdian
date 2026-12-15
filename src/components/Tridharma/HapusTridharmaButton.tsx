"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, CircleCheck, Loader2, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";

type Tahap = "tutup" | "tanya" | "proses" | "sukses" | "galat";

const SUKSES_MS = 1200;
const EXIT_MS = 150;

export interface HapusTridharmaButtonProps {
  id: number;
  judul: string;
  endpoint: string;
  entityLabel: string;
  entityTitle?: string;
  peringatan?: string;
  redirectTo?: string;
}

export default function HapusTridharmaButton({
  id,
  judul,
  endpoint,
  entityLabel,
  entityTitle: entityTitleProp,
  peringatan,
  redirectTo,
}: HapusTridharmaButtonProps) {
  const titleId = React.useId();
  const entityTitle =
    entityTitleProp ??
    entityLabel.charAt(0).toUpperCase() + entityLabel.slice(1);
  const router = useRouter();
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const [tahap, setTahap] = React.useState<Tahap>("tutup");
  const [closing, setClosing] = React.useState(false);
  const [galat, setGalat] = React.useState<string | null>(null);
  const [pesanSukses, setPesanSukses] = React.useState<string | null>(null);
  const selesaiRef = React.useRef(false);

  const tutupDenganAnimasi = React.useCallback((afterClose?: () => void) => {
    const d = dialogRef.current;
    if (!d || !d.open) {
      setClosing(false);
      setTahap("tutup");
      afterClose?.();
      return;
    }
    setClosing(true);
    window.setTimeout(() => {
      if (d.open) d.close();
      setClosing(false);
      setTahap("tutup");
      afterClose?.();
    }, EXIT_MS);
  }, []);

  React.useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (tahap !== "tutup" && !d.open) {
      d.showModal();
    }
  }, [tahap]);

  const selesaiSukses = React.useCallback(() => {
    if (selesaiRef.current) return;
    selesaiRef.current = true;
    tutupDenganAnimasi(() => {
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    });
  }, [router, redirectTo, tutupDenganAnimasi]);

  React.useEffect(() => {
    if (tahap !== "sukses") return;
    const t = window.setTimeout(selesaiSukses, SUKSES_MS);
    return () => window.clearTimeout(t);
  }, [tahap, selesaiSukses]);

  function buka() {
    selesaiRef.current = false;
    setClosing(false);
    setGalat(null);
    setPesanSukses(null);
    setTahap("tanya");
  }

  async function konfirmasi() {
    setTahap("proses");
    try {
      const res = await fetch(`${endpoint}/${encodeURIComponent(String(id))}`, {
        method: "DELETE",
      });
      const body = (await res.json().catch(() => null)) as {
        message?: string;
      } | null;

      if (!res.ok) {
        setGalat(
          body?.message ?? `Gagal menghapus ${entityLabel}. Coba lagi.`,
        );
        setTahap("galat");
        return;
      }

      setPesanSukses(body?.message ?? `${entityTitle} berhasil dihapus.`);
      setTahap("sukses");
    } catch {
      setGalat(
        "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.",
      );
      setTahap("galat");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={buka}
        aria-label={`Hapus ${entityLabel}: ${judul}`}
        title="Hapus"
        className="flex size-11 items-center justify-center rounded-lg text-[var(--color-danger-solid)] transition-colors hover:bg-[var(--color-danger-bg)]"
      >
        <Trash2 className="size-4.5" aria-hidden="true" />
      </button>

      <dialog
        ref={dialogRef}
        data-closing={closing ? "true" : undefined}
        aria-labelledby={titleId}
        onCancel={(e) => {
          e.preventDefault();
          if (tahap === "tanya" || tahap === "galat") tutupDenganAnimasi();
          else if (tahap === "sukses") selesaiSukses();
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            if (tahap === "tanya" || tahap === "galat") tutupDenganAnimasi();
            else if (tahap === "sukses") selesaiSukses();
          }
        }}
        className="m-auto w-[min(92vw,380px)] overflow-hidden whitespace-normal break-words rounded-2xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-0 text-left text-[var(--color-text-ink)] shadow-[0_16px_48px_rgba(11,42,76,0.22)] backdrop:bg-[#0b2a4c]/50 backdrop:backdrop-blur-[2px] dark:backdrop:bg-black/65"
      >
        {tahap === "sukses" ? (
          <div className="flex flex-col items-center gap-4 px-6 py-6 text-center">
            <span className="flex size-13 items-center justify-center rounded-2xl bg-[var(--color-success-bg)] text-[var(--color-success-text)]">
              <CircleCheck className="size-7" aria-hidden="true" />
            </span>
            <div role="status" className="w-full">
              <p
                id={titleId}
                className="font-[family-name:var(--font-lexend)] text-lg font-bold leading-6"
              >
                Berhasil dihapus
              </p>
              <p className="mt-1.5 text-sm leading-5 text-[var(--color-text-secondary)]">
                {pesanSukses ?? `${entityTitle} berhasil dihapus.`}
              </p>
            </div>
            <button
              type="button"
              onClick={selesaiSukses}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[var(--color-primary-strong)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text-inverse)] transition-colors hover:bg-[var(--color-primary)]"
            >
              OK
            </button>
          </div>
        ) : tahap === "galat" ? (
          <div className="flex flex-col items-center gap-4 px-6 py-6 text-center">
            <span className="flex size-13 items-center justify-center rounded-2xl bg-[var(--color-danger-bg)] text-[var(--color-danger-solid)]">
              <CircleAlert className="size-7" aria-hidden="true" />
            </span>
            <div role="alert" className="w-full">
              <p
                id={titleId}
                className="font-[family-name:var(--font-lexend)] text-lg font-bold leading-6"
              >
                Gagal menghapus {entityLabel}
              </p>
              <p className="mt-1.5 text-sm leading-5 text-[var(--color-text-secondary)]">
                {galat}
              </p>
            </div>
            <button
              type="button"
              onClick={() => tutupDenganAnimasi()}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[var(--color-danger-solid)] px-5 py-2.5 text-sm font-semibold text-[var(--color-text-inverse)] transition-colors hover:bg-[#93000a] dark:hover:bg-[#fca5a5]"
            >
              Tutup
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 px-6 py-6 text-center">
            <span className="flex size-13 items-center justify-center rounded-2xl bg-[var(--color-danger-bg)] text-[var(--color-danger-solid)]">
              <CircleAlert className="size-7" aria-hidden="true" />
            </span>
            <div className="w-full">
              <p
                id={titleId}
                className="font-[family-name:var(--font-lexend)] text-base font-bold leading-6"
              >
                Apakah Anda yakin untuk menghapus {entityLabel} ini?
              </p>
              <p className="mt-1.5 line-clamp-2 text-xs leading-4 text-[var(--color-text-secondary)]">
                {judul}
              </p>
              {peringatan && (
                <p className="mt-3 rounded-lg bg-[var(--color-warning-bg)] px-3 py-2 text-xs font-medium leading-4 text-[var(--color-warning-text)]">
                  {peringatan}
                </p>
              )}
            </div>
            <div className="grid w-full grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => tutupDenganAnimasi()}
                disabled={tahap === "proses"}
                className="min-h-11 rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] text-sm font-semibold text-[var(--color-text-ink)] transition-colors hover:bg-[var(--color-tint-neutral)] disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={konfirmasi}
                disabled={tahap === "proses"}
                className={cn(
                  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--color-danger-solid)] text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm transition-colors hover:bg-[#93000a] dark:hover:bg-[#fca5a5] disabled:opacity-60",
                )}
              >
                {tahap === "proses" ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Menghapus...
                  </>
                ) : (
                  "Hapus"
                )}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
