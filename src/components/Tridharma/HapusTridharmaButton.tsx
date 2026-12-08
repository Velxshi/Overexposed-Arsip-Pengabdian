"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, CircleCheck, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";

type Tahap = "tutup" | "tanya" | "proses" | "sukses";

const SUKSES_MS = 1600;

export interface HapusTridharmaButtonProps {
  id: number;
  judul: string;
  /** Endpoint dasar API resmi, mis. "/api/tridarma/publikasi", "/api/tridarma/kegiatan", "/api/tridarma/iprs", "/api/tridarma/buku" */
  endpoint: string;
  /** Nama entitas dalam huruf kecil/singkatan untuk label dialog, mis. "publikasi", "penelitian", "pengabdian", "HKI", "buku" */
  entityLabel: string;
  /** Nama entitas dengan huruf awal kapital untuk pesan sukses (opsional, otomatis dikapitalisasi dari entityLabel) */
  entityTitle?: string;
  /** Peringatan tambahan di dialog konfirmasi (mis. data turunan ikut terhapus). */
  peringatan?: string;
  /** Tujuan setelah terhapus. Dipakai di halaman detail, yang datanya sudah tidak ada. */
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
  const [galat, setGalat] = React.useState<string | null>(null);
  const [pesanSukses, setPesanSukses] = React.useState<string | null>(null);

  React.useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (tahap === "tutup") {
      if (d.open) d.close();
    } else if (!d.open) {
      d.showModal();
    }
  }, [tahap]);

  const selesai = React.useCallback(() => {
    setTahap("tutup");
    if (redirectTo) router.push(redirectTo);
    router.refresh();
  }, [router, redirectTo]);

  React.useEffect(() => {
    if (tahap !== "sukses") return;
    const t = window.setTimeout(selesai, SUKSES_MS);
    return () => window.clearTimeout(t);
  }, [tahap, selesai]);

  function buka() {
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
        setTahap("tanya");
        return;
      }

      setPesanSukses(body?.message ?? `${entityTitle} berhasil dihapus!`);
      setTahap("sukses");
    } catch {
      setGalat(
        "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.",
      );
      setTahap("tanya");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={buka}
        aria-label={`Hapus ${entityLabel}: ${judul}`}
        title="Hapus"
        className="flex size-11 items-center justify-center rounded-lg text-[var(--color-danger-solid)] hover:bg-[var(--color-danger-bg)]"
      >
        <Trash2 className="size-4.5" aria-hidden />
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onCancel={(e) => {
          e.preventDefault();
          if (tahap === "tanya") setTahap("tutup");
          else if (tahap === "sukses") selesai();
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            if (tahap === "tanya") setTahap("tutup");
            else if (tahap === "sukses") selesai();
          }
        }}
        className="m-auto w-[min(92vw,360px)] overflow-hidden whitespace-normal break-words rounded-2xl border-0 bg-[var(--color-bg-surface)] p-0 text-left text-[var(--color-text-ink)] shadow-xl backdrop:bg-black/40"
      >
        {tahap === "sukses" ? (
          <div className="flex flex-col items-center gap-3 px-6 py-7 text-center">
            <CircleCheck
              className="size-12 text-[var(--color-success-text)]"
              strokeWidth={1.5}
              aria-hidden
            />
            <p
              id={titleId}
              role="status"
              className="text-base font-semibold leading-6"
            >
              {pesanSukses ?? `${entityTitle} berhasil dihapus!`}
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 px-6 py-6 text-center">
            <CircleAlert
              className="size-12 text-[var(--color-danger-solid)]"
              strokeWidth={1.5}
              aria-hidden
            />
            <div className="w-full">
              <p
                id={titleId}
                className="text-base font-semibold leading-6"
              >
                Apakah Anda yakin untuk menghapus {entityLabel} ini?
              </p>
              <p className="mt-1.5 line-clamp-2 text-xs leading-4 text-[var(--color-text-secondary)]">
                {judul}
              </p>
              {peringatan && (
                <p className="mt-3 rounded-lg bg-[var(--color-warning-bg)] px-3 py-2 text-xs leading-4 font-medium text-[var(--color-warning-text)]">
                  {peringatan}
                </p>
              )}
              {galat && (
                <p
                  role="alert"
                  className="mt-3 rounded-lg bg-[var(--color-danger-bg)] px-3 py-2 text-xs leading-4 text-[var(--color-danger-solid)]"
                >
                  {galat}
                </p>
              )}
            </div>
            <div className="grid w-full grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTahap("tutup")}
                disabled={tahap === "proses"}
                className="min-h-11 rounded-lg bg-[var(--color-bg-surface)] text-sm font-semibold text-[var(--color-text-ink)] shadow-[0_1px_3px_rgba(11,42,76,0.25)] hover:bg-[var(--color-tint-neutral)] disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={konfirmasi}
                disabled={tahap === "proses"}
                className={cn(
                  "min-h-11 rounded-lg bg-[var(--color-danger-solid)] text-sm font-semibold text-[var(--color-text-inverse)] shadow-[0_1px_3px_rgba(11,42,76,0.25)] hover:opacity-90 disabled:opacity-60",
                )}
              >
                {tahap === "proses" ? "Menghapus..." : "Hapus"}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
