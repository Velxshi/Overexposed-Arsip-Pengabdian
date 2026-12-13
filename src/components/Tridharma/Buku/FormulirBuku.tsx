"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Send,
  X,
} from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { TAHUN_MIN } from "@/lib/kegiatan-form";
import InputPenulis, { parsePenulis } from "@/components/Tridharma/InputPenulis";
import {
  BUKU_ISBN_MAKS,
  BUKU_JENIS_MAKS,
  BUKU_JENIS_SARAN,
  BUKU_JUDUL_MAKS,
  BUKU_PENERBIT_MAKS,
} from "@/lib/buku-config";
import {
  ConfirmActionDialog,
  ResultFeedbackDialog,
} from "@/components/ui/action-dialog";
import { withFreshOnRevisit } from "@/components/ui/fresh-on-revisit";

type Nilai = {
  judul: string;
  tahun: string;
  penerbit: string;
  isbn: string;
  jenis: string;
  penulis: string;
  tempat_terbit: string;
};

export interface DataAwalBuku {
  id: number;
  judul: string;
  tahun: number | null;
  penerbit: string;
  isbn: string;
  jenis: string;
  penulis: string;
  tempat_terbit: string;
}

export interface FormulirBukuProps {
  /** Nama akun yang login, mengisi awal isian nama saat menambah. */
  namaSaya?: string;
  draftKey?: string;
  kembaliHref?: string;
  awal?: DataAwalBuku;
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
      className="gap-1 text-sm font-semibold leading-5 text-[#131b2e]"
    >
      {children}
      <span className="font-bold text-[#ba1a1a]">*</span>
    </Label>
  );
}

const inputClass =
  "h-11 rounded-lg border border-[#eaedff] bg-white px-3.5 py-3 text-sm text-[#131b2e] shadow-none placeholder:text-[#757684] focus-visible:border-[#1e40af] focus-visible:ring-1 focus-visible:ring-[#1e40af] disabled:cursor-not-allowed disabled:opacity-60";
const selectClass = cn(
  inputClass,
  "w-full appearance-none pr-10 outline-none focus-visible:outline-none",
);

const noSpinner =
  "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

const cardClass = "rounded-xl bg-white p-8 shadow-[0_1px_2px_rgba(0,0,0,0.05)]";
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

export function FormulirBuku({
  namaSaya,
  draftKey,
  kembaliHref,
  awal: dataAwal,
}: FormulirBukuProps) {
  const router = useRouter();
  const modeEdit = dataAwal !== undefined;
  const kembali = kembaliHref ?? "/tridharma/buku";
  const kunciDraf = modeEdit ? undefined : draftKey;

  const awal = React.useMemo<Nilai>(
    () =>
      dataAwal
        ? {
            judul: dataAwal.judul,
            tahun: dataAwal.tahun !== null ? String(dataAwal.tahun) : "",
            penerbit: dataAwal.penerbit,
            isbn: dataAwal.isbn,
            jenis: dataAwal.jenis,
            penulis: dataAwal.penulis,
            tempat_terbit: dataAwal.tempat_terbit,
          }
        : { judul: "", tahun: "", penerbit: "", isbn: "", jenis: "", penulis: namaSaya ? `${namaSaya}; ` : "", tempat_terbit: "" },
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

  const ubah = (kunci: keyof Nilai, v: string) =>
    setNilai((s) => ({ ...s, [kunci]: v }));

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
          for (const k of ["judul", "tahun", "penerbit", "isbn", "jenis", "penulis", "tempat_terbit"] as const) {
            if (typeof draf.nilai?.[k] === "string")
              pulih[k] = draf.nilai[k] as string;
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
        const tidakBerubah = (Object.keys(awal) as (keyof Nilai)[]).every(
          (k) => nilai[k] === awal[k],
        );
        if (tidakBerubah) {
          localStorage.removeItem(kunciDraf);
          return;
        }
        localStorage.setItem(kunciDraf, JSON.stringify({ nilai }));
        setPesanDraf(
          `Draf disimpan di perangkat ini pukul ${jamWib(new Date())} WIB.`,
        );
      } catch {
        // abaikan
      }
    }, 800);
    return () => window.clearTimeout(timer);
  }, [nilai, awal, siap, kunciDraf]);

  React.useEffect(() => {
    if (error)
      errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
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
    if (!dataAwal && parsePenulis(nilai.penulis).length === 0) {
      const pesan =
        "Isi minimal satu penulis. Pisahkan beberapa penulis dengan titik koma (;).";
      setError(pesan);
      return;
    }

    if (dataAwal) {
      setConfirmEditOpen(true);
      return;
    }

    void kirimBuku();
  };

  async function kirimBuku() {
    if (submitting) return;
    setSubmitting(true);
    setConfirmEditOpen(false);
    try {
      const namaDikirim = Object.fromEntries(
        (["penulis"] as const)
          .filter((k) =>
            dataAwal ? nilai[k] !== awal[k] : parsePenulis(nilai[k]).length > 0,
          )
          .map((k) => [k, parsePenulis(nilai[k]).join("; ") || null]),
      );

      const payload = {
        judul: nilai.judul.trim(),
        tahun: Number(nilai.tahun),
        kategori: nilai.jenis.trim() || null,
        penerbit: nilai.penerbit.trim() || null,
        isbn: nilai.isbn.trim() || null,
        ...(!dataAwal || nilai.tempat_terbit !== awal.tempat_terbit
          ? { tempat_terbit: nilai.tempat_terbit.trim() || null }
          : {}),
        ...namaDikirim,
      };

      const res = await fetch(
        dataAwal ? `/api/tridarma/buku/${dataAwal.id}` : "/api/tridarma/buku",
        {
          method: dataAwal ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const body = (await res.json().catch(() => null)) as {
        message?: string;
      } | null;

      if (!res.ok) {
        const pesan = body?.message ?? "Gagal menyimpan data buku.";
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

      const pesan =
        body?.message ??
        (dataAwal
          ? "Perubahan buku berhasil disimpan."
          : "Buku berhasil disimpan.");
      setSukses(pesan);
      setFeedback({
        variant: "success",
        title: dataAwal ? "Perubahan buku disimpan" : "Buku berhasil disimpan",
        message: pesan,
      });
    } catch {
      const pesan =
        "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.";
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

  const opsiJenis =
    nilai.jenis && !BUKU_JENIS_SARAN.includes(nilai.jenis)
      ? [...BUKU_JENIS_SARAN, nilai.jenis]
      : BUKU_JENIS_SARAN;

  return (
    <form
      onSubmit={handleSubmit}
      aria-busy={submitting}
      className="flex w-full flex-1 flex-col justify-between bg-[#faf8ff]"
    >
      <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-6 px-4 py-6 sm:px-8">
        {pesanDraf && !sukses && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2.5 rounded-xl bg-[#d6f6e8] px-4 py-3 text-sm font-medium text-[#131b2e]"
          >
            <CheckCircle2
              className="size-[18px] shrink-0 text-[#176f41]"
              aria-hidden
            />
            {pesanDraf}
          </div>
        )}

        {sukses && (
          <div
            ref={suksesRef}
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="size-4" aria-hidden />
              {sukses}
            </span>
            <Link
              href={kembali}
              className="font-semibold underline underline-offset-2"
            >
              Lihat daftar buku
            </Link>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4 rounded-xl bg-white px-8 py-7 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <h1
            className={cn(
              headingFont,
              "text-[28px] font-bold leading-9 tracking-[-0.7px] text-[#131b2e]",
            )}
          >
            {modeEdit ? "Edit Data Buku" : "Formulir Data Buku"}
          </h1>
          {!modeEdit && (
            <span className="inline-flex items-center gap-2 rounded-full bg-[#eaedff] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.44px] text-[#444653]">
              <span className="size-2 rounded-full bg-[#757684]" aria-hidden />
              Status: Draft (tersimpan otomatis)
            </span>
          )}
        </div>

        {error && (
          <div ref={errorRef}>
            <Alert
              variant="destructive"
              className="relative border-[#ba1a1a]/30 bg-[#ba1a1a]/5 pr-12 text-[#ba1a1a]"
            >
              <AlertCircle className="size-4" />
              <AlertTitle className="font-semibold">Gagal menyimpan</AlertTitle>
              <AlertDescription className="text-[#ba1a1a]/90">
                {error}
              </AlertDescription>
              <button
                type="button"
                aria-label="Tutup notifikasi"
                onClick={() => setError(null)}
                className="absolute right-3 top-3 rounded-md p-1 text-[#ba1a1a] hover:bg-[#ba1a1a]/10"
              >
                <X className="size-4" />
              </button>
            </Alert>
          </div>
        )}

        <section className={cardClass}>
          <h2
            className={cn(
              headingFont,
              "mb-6 text-xl font-bold leading-7 text-[#131b2e]",
            )}
          >
            Informasi Utama
          </h2>

          <fieldset
            disabled={submitting}
            className="m-0 flex min-w-0 flex-col gap-6 border-0 p-0"
          >
            <div className="flex flex-col gap-1.5">
              <RequiredLabel htmlFor="judul">Judul Buku</RequiredLabel>
              <Input
                id="judul"
                name="judul"
                required
                maxLength={BUKU_JUDUL_MAKS}
                value={nilai.judul}
                onChange={(e) => ubah("judul", e.target.value)}
                aria-describedby="judul-bantuan"
                placeholder="Masukkan judul buku"
                className={inputClass}
              />
              <p
                id="judul-bantuan"
                className="flex items-center gap-1.5 pt-0.5 text-[13px] leading-[18px] text-[#444653]"
              >
                <CheckCircle2
                  className="size-[13px] shrink-0 text-[#176f41]"
                  aria-hidden
                />
                Judul sesuai dengan format RKAT Prodi Rekayasa Perangkat Lunak.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <RequiredLabel htmlFor="tahun">Tahun Terbit</RequiredLabel>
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
                <RequiredLabel htmlFor="penerbit">Penerbit</RequiredLabel>
                <Input
                  id="penerbit"
                  name="penerbit"
                  required
                  maxLength={BUKU_PENERBIT_MAKS}
                  value={nilai.penerbit}
                  onChange={(e) => ubah("penerbit", e.target.value)}
                  placeholder="Contoh: UPI Press"
                  className={inputClass}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <RequiredLabel htmlFor="isbn">Nomor ISBN</RequiredLabel>
                <Input
                  id="isbn"
                  name="isbn"
                  inputMode="numeric"
                  required
                  maxLength={BUKU_ISBN_MAKS}
                  value={nilai.isbn}
                  onChange={(e) => ubah("isbn", e.target.value)}
                  placeholder="Contoh: 9786231796523"
                  className={inputClass}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <RequiredLabel htmlFor="jenis">Jenis Buku</RequiredLabel>
                <div className="relative">
                  <select
                    id="jenis"
                    name="jenis"
                    required
                    value={nilai.jenis}
                    onChange={(e) =>
                      ubah("jenis", e.target.value.slice(0, BUKU_JENIS_MAKS))
                    }
                    className={selectClass}
                  >
                    <option value="" disabled>
                      Pilih jenis buku
                    </option>
                    {opsiJenis.map((j) => (
                      <option key={j} value={j}>
                        {j}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-[#444653]"
                    aria-hidden
                  />
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="tempat_terbit" className="text-sm font-semibold leading-5 text-[#131b2e]">
                Tempat Terbit
              </Label>
              <Input
                id="tempat_terbit"
                name="tempat_terbit"
                maxLength={200}
                value={nilai.tempat_terbit}
                onChange={(e) => ubah("tempat_terbit", e.target.value)}
                placeholder="Contoh: Bandung"
                className={inputClass}
              />
            </div>
          </fieldset>
        </section>

        <section className={cardClass}>
          <h2
            className={cn(
              headingFont,
              "text-xl font-bold leading-7 text-[#131b2e]",
            )}
          >
            Penulis Buku
          </h2>

          <fieldset disabled={submitting} className="m-0 min-w-0 border-0 p-0">
            <InputPenulis
              nilai={nilai.penulis}
              onChange={(v) => ubah("penulis", v)}
              wajib={!modeEdit}
              className={inputClass}
            />
          </fieldset>
        </section>
      </div>

      <div className="sticky bottom-0 z-20 mt-auto flex min-h-20 flex-wrap items-center justify-between gap-4 border-t border-[var(--color-border-default)] bg-white/95 px-4 py-3 shadow-[0_-4px_16px_rgba(11,42,76,0.06)] backdrop-blur-[6px] sm:px-8">
        <Link
          href={kembali}
          aria-disabled={submitting}
          className="inline-flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#444653] hover:bg-[#f2f3ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e40af]"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Batal / Kembali ke Direktori
        </Link>

        <Button
          type="submit"
          disabled={submitting}
          className="min-h-11 min-w-[164px] gap-1.5 rounded-lg bg-[#00288e] px-5 text-sm font-semibold text-white shadow-sm hover:bg-[#0101b7] disabled:opacity-80"
        >
          {submitting ? (
            <>
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              Menyimpan...
            </>
          ) : (
            <>
              {modeEdit ? "Simpan Perubahan" : "Simpan Buku"}
              <Send className="size-3.5" aria-hidden="true" />
            </>
          )}
        </Button>
      </div>

      <ConfirmActionDialog
        open={confirmEditOpen}
        loading={submitting}
        title="Simpan perubahan buku?"
        description="Perubahan pada data buku ini akan disimpan."
        onCancel={() => setConfirmEditOpen(false)}
        onConfirm={() => void kirimBuku()}
      />

      <ResultFeedbackDialog
        open={feedback !== null}
        variant={feedback?.variant ?? "success"}
        title={feedback?.title ?? ""}
        message={feedback?.message ?? ""}
        onClose={handleFeedbackClose}
      />
    </form>
  );
}

export default withFreshOnRevisit(FormulirBuku);
