"use client";

import * as React from "react";
import { AlertCircle, ArrowLeft, Info, Loader2, Send, X } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { withFreshOnRevisit } from "@/components/ui/fresh-on-revisit";

export type FormKategoriArsipValues = {
  kode: string;
  nama: string;
  retensiAktif: number;
  retensiInaktif: number;
};

export interface FormulirKategoriArsipProps {
  /** Nilai awal (berguna untuk mode edit) */
  defaultValues?: Partial<FormKategoriArsipValues>;
  /**
   * Dipanggil saat form valid & disubmit.
   * Kalau gagal, LEMPAR error (throw new Error("pesan")) supaya pesannya tampil di form.
   */
  onSubmit?: (values: FormKategoriArsipValues) => void | Promise<void>;
  /** Dipanggil saat klik "Batal / Kembali ke Direktori" */
  onCancel?: () => void;
  /** Opsional: paksa status loading dari luar */
  isSubmitting?: boolean;
  className?: string;
}

function RequiredLabel({
  htmlFor,
  children,
}: {
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <Label
      htmlFor={htmlFor}
      className="gap-1 text-xs font-semibold leading-4 tracking-[0.24px] text-[var(--color-text-ink)]"
    >
      {children}
      <span className="font-bold text-[var(--color-danger-solid)]">*</span>
    </Label>
  );
}

function FieldHint({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-1 pt-0.5 text-[13px] leading-[18px] text-[var(--color-text-secondary)]">
      <Info className="size-[13px] shrink-0" />
      {children}
    </p>
  );
}

const inputClass =
  "h-11 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] px-3.5 py-3 text-sm text-[var(--color-text-ink)] shadow-none placeholder:text-[var(--color-text-muted)] focus-visible:border-[var(--color-primary-strong)] focus-visible:ring-1 focus-visible:ring-[var(--color-primary-strong)] disabled:cursor-not-allowed disabled:opacity-60";

const numberInputClass =
  "pr-[84px] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

function FormulirKategoriArsipInner({
  defaultValues,
  onSubmit,
  onCancel,
  isSubmitting,
  className,
}: FormulirKategoriArsipProps) {
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const errorRef = React.useRef<HTMLDivElement>(null);

  const isLoading = isSubmitting ?? submitting;

  // Scroll ke notifikasi error saat muncul
  React.useEffect(() => {
    if (error) {
      errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [error]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isLoading) return;

    const fd = new FormData(e.currentTarget);
    const values: FormKategoriArsipValues = {
      kode: String(fd.get("kode") ?? "").trim(),
      nama: String(fd.get("nama") ?? "").trim(),
      retensiAktif: Number(fd.get("retensiAktif")),
      retensiInaktif: Number(fd.get("retensiInaktif")),
    };

    try {
      setError(null);
      setSubmitting(true);
      await onSubmit?.(values);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Terjadi kesalahan saat menyimpan kategori. Silakan coba lagi.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-busy={isLoading}
      className={cn("flex w-full flex-1 flex-col justify-between bg-[var(--color-bg-page)]", className)}
    >
      <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-6 px-4 py-6 sm:px-8">
        {/* Page title */}
        <div className="flex items-center rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-6 py-4 shadow-[0_1px_1px_rgba(0,0,0,0.05)]">
          <h1 className="text-2xl font-bold leading-8 tracking-[-0.5px] text-[var(--color-text-ink)] sm:text-[28px] sm:leading-9">
            {defaultValues ? "Ubah Kategori Arsip" : "Formulir Kategori Arsip"}
          </h1>
        </div>

        {/* Notifikasi error */}
        {error && (
          <div ref={errorRef}>
            <Alert
              variant="destructive"
              className="relative border-[var(--color-danger-solid)]/30 bg-[var(--color-danger-bg)] pr-12 text-[var(--color-danger-solid)]"
            >
              <AlertCircle className="size-4" />
              <AlertTitle className="font-semibold">Gagal menyimpan</AlertTitle>
              <AlertDescription className="text-[var(--color-danger-solid)]">
                {error}
              </AlertDescription>
              <button
                type="button"
                aria-label="Tutup notifikasi"
                onClick={() => setError(null)}
                className="absolute right-3 top-3 rounded-md p-1 text-[var(--color-danger-solid)] hover:bg-[var(--color-danger-solid)]/10"
              >
                <X className="size-4" />
              </button>
            </Alert>
          </div>
        )}

        {/* Card: Informasi Kategori */}
        <section className="overflow-hidden rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <div className="border-b border-[var(--color-border-default)] bg-[var(--color-tint-primary)] px-6 py-4">
            <h2 className="text-base font-bold leading-6 text-[var(--color-text-ink)]">
              Informasi Kategori
            </h2>
          </div>

          {/* fieldset disabled -> semua input ikut nonaktif saat loading */}
          <fieldset
            disabled={isLoading}
            className="m-0 flex min-w-0 flex-col gap-6 border-0 p-6"
          >
            {/* Kode Klasifikasi */}
            <div className="flex flex-col gap-1.5">
              <RequiredLabel htmlFor="kode">Kode Klasifikasi</RequiredLabel>
              <Input
                id="kode"
                name="kode"
                required
                defaultValue={defaultValues?.kode}
                placeholder="Contoh: DL.01 atau KU.02"
                className={inputClass}
              />
              <FieldHint>
                Gunakan standar format kode unit pengolah dan sub-kode
                klasifikasi UPI.
              </FieldHint>
            </div>

            {/* Nama Kategori */}
            <div className="flex flex-col gap-1.5">
              <RequiredLabel htmlFor="nama">Nama Kategori</RequiredLabel>
              <Input
                id="nama"
                name="nama"
                required
                defaultValue={defaultValues?.nama}
                placeholder="Masukkan nama kategori arsip (misal: Kurikulum & Pembelajaran)"
                className={inputClass}
              />
              <FieldHint>
                Nama kelompok berkas arsip yang jelas dan representatif.
              </FieldHint>
            </div>

            {/* Retensi (2 kolom) */}
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <RequiredLabel htmlFor="retensiAktif">
                  Retensi Aktif (Tahun)
                </RequiredLabel>
                <div className="relative">
                  <Input
                    id="retensiAktif"
                    name="retensiAktif"
                    type="number"
                    min={0}
                    required
                    defaultValue={defaultValues?.retensiAktif}
                    placeholder="2"
                    className={cn(inputClass, numberInputClass)}
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded bg-[var(--color-tint-primary)] px-2 py-0.5 text-xs font-semibold leading-4 tracking-[0.24px] text-[var(--color-text-secondary)]">
                    Tahun
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <RequiredLabel htmlFor="retensiInaktif">
                  Retensi Inaktif (Tahun)
                </RequiredLabel>
                <div className="relative">
                  <Input
                    id="retensiInaktif"
                    name="retensiInaktif"
                    type="number"
                    min={0}
                    required
                    defaultValue={defaultValues?.retensiInaktif}
                    placeholder="5"
                    className={cn(inputClass, numberInputClass)}
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded bg-[var(--color-tint-primary)] px-2 py-0.5 text-xs font-semibold leading-4 tracking-[0.24px] text-[var(--color-text-secondary)]">
                    Tahun
                  </span>
                </div>
              </div>
            </div>
          </fieldset>
        </section>
      </div>

      {/* Sticky action bar */}
      <div className="sticky bottom-0 z-20 mt-auto flex min-h-20 flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border-default)] bg-[var(--color-bg-surface)]/95 px-4 py-3 shadow-[0_-4px_16px_rgba(11,42,76,0.06)] backdrop-blur-[6px] sm:px-8">
        <Button
          type="button"
          variant="ghost"
          disabled={isLoading}
          onClick={onCancel}
          className="min-h-11 gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-tint-primary)] hover:text-[var(--color-text-ink)]"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Batal / Kembali ke Direktori
        </Button>

        <Button
          type="submit"
          disabled={isLoading}
          className="min-h-11 min-w-[164px] gap-2 rounded-lg bg-[var(--color-primary-strong)] px-5 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm hover:bg-[var(--color-primary)] disabled:opacity-80"
        >
          {isLoading ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Menyimpan...
            </>
          ) : (
            <>
              {defaultValues ? "Simpan Perubahan" : "Simpan Kategori"}
              <Send className="size-3.5" aria-hidden="true" />
            </>
          )}
        </Button>
      </div>
    </form>
  );
}

export const FormulirKategoriArsip = withFreshOnRevisit(
  FormulirKategoriArsipInner,
);

export default FormulirKategoriArsip;