"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, Building2, CheckCircle2, ChevronDown, Loader2, Send, X } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { TAHUN_MIN } from "@/lib/kegiatan-form";
import InputPenulis, { parsePenulis } from "@/components/Tridharma/InputPenulis";
import { HKI_JENIS_MAKS, HKI_JUDUL_MAKS, HKI_TIPE_SARAN } from "@/lib/hki-config";
import { ConfirmActionDialog, ResultFeedbackDialog } from "@/components/ui/action-dialog";
import { withFreshOnRevisit } from "@/components/ui/fresh-on-revisit";

const PRODI_DEFAULT = "S1 Rekayasa Perangkat Lunak";

type Nilai = {
  judul: string;
  tahun: string;
  jenis: string;
  inventor: string;
  pemegang: string;
  nomor_permohonan: string;
};

export interface DataAwalHki {
  id: number;
  judul: string;
  tahun: number | null;
  jenis: string;
  inventor: string;
  pemegang: string;
  nomor_permohonan: string;
}

export interface FormulirHkiProps {
  /** Nama akun yang login, mengisi awal isian nama saat menambah. */
  namaSaya?: string;
  programStudi?: string;
  draftKey?: string;
  kembaliHref?: string;
  awal?: DataAwalHki;
}

function RequiredLabel({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <Label htmlFor={htmlFor} className="gap-1 text-sm font-semibold leading-5 text-[var(--color-text-ink)]">
      {children}
      <span className="font-bold text-[var(--color-danger-solid)]">*</span>
    </Label>
  );
}

const inputClass =
  "h-11 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] px-3.5 py-3 text-sm text-[var(--color-text-ink)] shadow-none placeholder:text-[var(--color-text-muted)] focus-visible:border-[var(--color-primary-strong)] focus-visible:ring-1 focus-visible:ring-[var(--color-primary-strong)] disabled:cursor-not-allowed disabled:opacity-60";
const selectClass = cn(inputClass, "w-full appearance-none pr-10 outline-none focus-visible:outline-none");

const noSpinner = "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

const cardClass = "rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-8 shadow-[0_1px_2px_rgba(0,0,0,0.05)]";
const headingFont = "font-[family-name:var(--font-lexend)]";

function jamWib(d: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(d)
    .replace(".", ":");
}

function FormulirHkiInner({ namaSaya, programStudi, draftKey, kembaliHref, awal: dataAwal }: FormulirHkiProps) {
  const router = useRouter();
  const modeEdit = dataAwal !== undefined;
  const kembali = kembaliHref ?? "/tridharma/hki";
  const kunciDraf = modeEdit ? undefined : draftKey;

  const awal = React.useMemo<Nilai>(
    () =>
      dataAwal
        ? {
            judul: dataAwal.judul,
            tahun: dataAwal.tahun !== null ? String(dataAwal.tahun) : "",
            jenis: dataAwal.jenis,
            inventor: dataAwal.inventor,
            pemegang: dataAwal.pemegang,
            nomor_permohonan: dataAwal.nomor_permohonan,
          }
        : { judul: "", tahun: "", jenis: "", inventor: namaSaya ? `${namaSaya}; ` : "", pemegang: "", nomor_permohonan: "" },
    [dataAwal, namaSaya],
  );

  const [nilai, setNilai] = React.useState<Nilai>(awal);
  const [siap, setSiap] = React.useState(false);
  const [pesanDraf, setPesanDraf] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [confirmEditOpen, setConfirmEditOpen] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    variant: "success" | "error";
    title: string;
    message: string;
  } | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [sukses, setSukses] = React.useState<string | null>(null);
  const errorRef = React.useRef<HTMLDivElement>(null);
  const suksesRef = React.useRef<HTMLDivElement>(null);

  const ubah = (kunci: keyof Nilai, v: string) => setNilai((s) => ({ ...s, [kunci]: v }));

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!kunciDraf) {
        setSiap(true);
        return;
      }
      try {
        const mentah = localStorage.getItem(kunciDraf);
        if (mentah) {
          const draf = JSON.parse(mentah) as {
            nilai?: Partial<Record<keyof Nilai, unknown>>;
          };
          const pulih: Partial<Nilai> = {};
          for (const k of ["judul", "tahun", "jenis", "inventor", "pemegang", "nomor_permohonan"] as const) {
            if (typeof draf.nilai?.[k] === "string") pulih[k] = draf.nilai[k] as string;
          }

          if (Object.keys(pulih).length > 0) {
            setNilai((s) => ({ ...s, ...pulih }));
            setPesanDraf("Draf sebelumnya dipulihkan dari perangkat ini.");
          }
        }
      } catch {
        // abaikan
      }
      setSiap(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [kunciDraf]);

  React.useEffect(() => {
    if (!siap || !kunciDraf) return;
    const timer = window.setTimeout(() => {
      try {
        const tidakBerubah = (Object.keys(awal) as (keyof Nilai)[]).every((k) => nilai[k] === awal[k]);
        if (tidakBerubah) {
          localStorage.removeItem(kunciDraf);
          return;
        }
        localStorage.setItem(kunciDraf, JSON.stringify({ nilai }));
        setPesanDraf(`Draf disimpan di perangkat ini pukul ${jamWib(new Date())} WIB.`);
      } catch {
        // abaikan
      }
    }, 800);
    return () => window.clearTimeout(timer);
  }, [nilai, awal, siap, kunciDraf]);

  React.useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [error]);

  React.useEffect(() => {
    if (sukses)
      suksesRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
  }, [sukses]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    setError(null);
    setSukses(null);
    if (!dataAwal && parsePenulis(nilai.inventor).length === 0) {
      const pesan = "Isi minimal satu inventor. Pisahkan beberapa nama dengan titik koma (;).";
      setError(pesan);

      return;
    }

    if (dataAwal) {
      setConfirmEditOpen(true);
      return;
    }

    void kirimHki();
  };

  async function kirimHki() {
    if (submitting) return;
    setSubmitting(true);
    setConfirmEditOpen(false);
    try {
      const namaDikirim = Object.fromEntries((["inventor", "pemegang"] as const).filter((k) => (dataAwal ? nilai[k] !== awal[k] : parsePenulis(nilai[k]).length > 0)).map((k) => [k, parsePenulis(nilai[k]).join("; ") || null]));

      const payload = {
        judul: nilai.judul.trim(),
        tahun: Number(nilai.tahun),
        jenis: nilai.jenis.trim(),
        ...(dataAwal ? (nilai.nomor_permohonan !== awal.nomor_permohonan ? { nomor_permohonan: nilai.nomor_permohonan.trim() || null } : {}) : { nomor_permohonan: nilai.nomor_permohonan.trim() || null }),
        ...namaDikirim,
      };

      const res = await fetch(dataAwal ? `/api/tridarma/iprs/${dataAwal.id}` : "/api/tridarma/iprs", {
        method: dataAwal ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await res.json().catch(() => null)) as {
        message?: string;
      } | null;

      if (!res.ok) {
        const pesan = body?.message ?? "Gagal menyimpan data HKI.";
        setError(pesan);

        return;
      }

      if (!dataAwal && kunciDraf) {
        try {
          localStorage.removeItem(kunciDraf);
        } catch {
          // abaikan
        }
      }

      const pesan = body?.message ?? (dataAwal ? "Perubahan HKI berhasil disimpan." : "HKI berhasil disimpan.");
      setSukses(pesan);
      setFeedback({
        variant: "success",
        title: dataAwal ? "Perubahan HKI disimpan" : "HKI berhasil disimpan",
        message: pesan,
      });
    } catch {
      const pesan = "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.";
      setError(pesan);
    } finally {
      setSubmitting(false);
    }
  }

  function handleFeedbackClose() {
    const wasSuccess = feedback?.variant === "success";
    setFeedback(null);
    if (wasSuccess) {
      router.push(kembali);
      router.refresh();
    }
  }

  const opsiTipe = nilai.jenis && !HKI_TIPE_SARAN.includes(nilai.jenis) ? [...HKI_TIPE_SARAN, nilai.jenis] : HKI_TIPE_SARAN;

  return (
    <form onSubmit={handleSubmit} aria-busy={submitting} className="flex w-full flex-1 flex-col justify-between bg-[var(--color-bg-page)]">
      <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-6 px-4 py-6 sm:px-8">
        {pesanDraf && !sukses && (
          <div role="status" aria-live="polite" className="flex items-center gap-2.5 rounded-xl bg-[var(--color-success-bg)] px-4 py-3 text-sm font-medium text-[var(--color-text-ink)]">
            <CheckCircle2 className="size-[18px] shrink-0 text-[var(--color-success-text)]" aria-hidden />
            {pesanDraf}
          </div>
        )}

        {sukses && (
          <div ref={suksesRef} role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-success-text)]/30 bg-[var(--color-success-bg)] px-4 py-3 text-sm text-[var(--color-success-text)]">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="size-4" aria-hidden />
              {sukses}
            </span>
            <Link href={kembali} className="font-semibold underline underline-offset-2">
              Lihat daftar HKI
            </Link>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-8 py-7 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <h1 className={cn(headingFont, "text-[28px] font-bold leading-9 tracking-[-0.7px] text-[var(--color-text-ink)]")}>{modeEdit ? "Edit Data HKI" : "Formulir Data HKI"}</h1>
          {!modeEdit && (
            <span className="inline-flex items-center gap-2 rounded-full bg-[var(--color-tint-primary)] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.44px] text-[var(--color-text-secondary)]">
              <span className="size-2 rounded-full bg-[var(--color-text-muted)]" aria-hidden />
              Status: Draft (tersimpan otomatis)
            </span>
          )}
        </div>

        {error && (
          <div ref={errorRef}>
            <Alert variant="destructive" className="relative border-[var(--color-danger-solid)]/30 bg-[var(--color-danger-bg)] pr-12 text-[var(--color-danger-solid)]">
              <AlertCircle className="size-4" />
              <AlertTitle className="font-semibold">Gagal menyimpan</AlertTitle>
              <AlertDescription className="text-[var(--color-danger-solid)]">{error}</AlertDescription>
              <button type="button" aria-label="Tutup notifikasi" onClick={() => setError(null)} className="absolute right-3 top-3 rounded-md p-1 text-[var(--color-danger-solid)] hover:bg-[var(--color-danger-solid)]/10">
                <X className="size-4" />
              </button>
            </Alert>
          </div>
        )}

        <section className={cardClass}>
          <h2 className={cn(headingFont, "mb-6 text-xl font-bold leading-7 text-[var(--color-text-ink)]")}>Informasi Utama</h2>

          <fieldset disabled={submitting} className="m-0 flex min-w-0 flex-col gap-6 border-0 p-0">
            <div className="flex flex-col gap-1.5">
              <RequiredLabel htmlFor="judul">Nama/Judul HKI</RequiredLabel>
              <Input
                id="judul"
                name="judul"
                required
                maxLength={HKI_JUDUL_MAKS}
                value={nilai.judul}
                onChange={(e) => ubah("judul", e.target.value)}
                aria-describedby="judul-bantuan"
                placeholder="Masukkan nama atau judul HKI"
                className={inputClass}
              />
              <p id="judul-bantuan" className="flex items-center gap-1.5 pt-0.5 text-[13px] leading-[18px] text-[var(--color-text-secondary)]">
                <CheckCircle2 className="size-[13px] shrink-0 text-[var(--color-success-text)]" aria-hidden />
                Judul sesuai dengan format RKAT Prodi Rekayasa Perangkat Lunak.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <RequiredLabel htmlFor="tahun">Tahun</RequiredLabel>
                <Input
                  id="tahun"
                  name="tahun"
                  type="number"
                  inputMode="numeric"
                  required
                  min={TAHUN_MIN}
                  max={new Date().getFullYear() + 1}
                  value={nilai.tahun}
                  onChange={(e) => ubah("tahun", e.target.value.slice(0, 4))}
                  placeholder={String(new Date().getFullYear())}
                  className={cn(inputClass, noSpinner)}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <RequiredLabel htmlFor="jenis">Tipe HKI</RequiredLabel>
                <div className="relative">
                  <select id="jenis" name="jenis" required value={nilai.jenis} onChange={(e) => ubah("jenis", e.target.value.slice(0, HKI_JENIS_MAKS))} className={selectClass}>
                    <option value="" disabled>
                      Pilih tipe HKI
                    </option>
                    {opsiTipe.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--color-text-secondary)]" aria-hidden />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="nomor_permohonan" className="text-sm font-semibold leading-5 text-[var(--color-text-ink)]">
                Nomor Permohonan
              </Label>
              <Input
                id="nomor_permohonan"
                name="nomor_permohonan"
                maxLength={100}
                value={nilai.nomor_permohonan}
                onChange={(e) => ubah("nomor_permohonan", e.target.value)}
                aria-describedby="nomor-bantuan"
                placeholder="Contoh: EC00202140187"
                className={inputClass}
              />
              <p id="nomor-bantuan" className="text-[13px] leading-[18px] text-[var(--color-text-secondary)]">
                Isi sesuai sertifikat supaya data yang sudah ada bisa dikenali.
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-sm font-semibold leading-5 text-[var(--color-text-ink)]">Program Studi / Unit Pengusul</Label>
              <div className="flex items-center gap-2.5 rounded-lg bg-[var(--color-tint-primary)] px-3 py-2.5 text-sm font-semibold text-[var(--color-text-ink)]">
                <Building2 className="size-4 shrink-0 text-[var(--color-primary-strong)]" aria-hidden />
                {programStudi || PRODI_DEFAULT}
              </div>
            </div>
          </fieldset>
        </section>

        <section className={cardClass}>
          <h2 className={cn(headingFont, "text-xl font-bold leading-7 text-[var(--color-text-ink)]")}>Inventor dan Pemegang</h2>

          <fieldset disabled={submitting} className="m-0 min-w-0 border-0 p-0">
            <InputPenulis id="inventor" sebutan="Inventor" nilai={nilai.inventor} onChange={(v) => ubah("inventor", v)} wajib={!modeEdit} className={inputClass} />
            <InputPenulis id="pemegang" sebutan="Pemegang" nilai={nilai.pemegang} onChange={(v) => ubah("pemegang", v)} wajib={false} maksKarakter={255} className={inputClass} catatan="Boleh nama lembaga. Isian ini opsional." />
          </fieldset>
        </section>
      </div>

      <div className="sticky bottom-0 z-20 mt-auto flex min-h-20 flex-wrap items-center justify-between gap-4 border-t border-[var(--color-border-default)] bg-[var(--color-bg-surface)]/95 px-4 py-3 shadow-[0_-4px_16px_rgba(11,42,76,0.06)] backdrop-blur-[6px] sm:px-8">
        <Link
          href={kembali}
          aria-disabled={submitting}
          className="inline-flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-tint-primary)] hover:text-[var(--color-text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-strong)]"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Batal / Kembali ke Direktori
        </Link>

        <Button type="submit" disabled={submitting} className="min-h-11 min-w-[164px] gap-1.5 rounded-lg bg-[var(--color-primary-strong)] px-5 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm hover:bg-[var(--color-primary)] disabled:opacity-80">
          {submitting ? (
            <>
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              Menyimpan...
            </>
          ) : (
            <>
              {modeEdit ? "Simpan Perubahan" : "Simpan HKI"}
              <Send className="size-3.5" aria-hidden="true" />
            </>
          )}
        </Button>
      </div>

      <ConfirmActionDialog open={confirmEditOpen} loading={submitting} title="Simpan perubahan HKI?" description="Perubahan pada data HKI ini akan disimpan." onCancel={() => setConfirmEditOpen(false)} onConfirm={() => void kirimHki()} />

      <ResultFeedbackDialog open={feedback !== null} variant={feedback?.variant ?? "success"} title={feedback?.title ?? ""} message={feedback?.message ?? ""} onClose={handleFeedbackClose} />
    </form>
  );
}

export const FormulirHki = withFreshOnRevisit(FormulirHkiInner);

export default FormulirHki;
