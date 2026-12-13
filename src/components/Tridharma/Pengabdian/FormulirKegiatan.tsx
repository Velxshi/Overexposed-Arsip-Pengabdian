"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Info,
  Loader2,
  Send,
  X,
} from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import InputPenulis from "@/components/Tridharma/InputPenulis";
import {
  JUDUL_MAKS,
  PENULIS_MAKS,
  SUMBER_DANA_MAKS,
  TAHUN_MIN,
  digitDana,
  parsePenulis,
  tampilDana,
} from "@/lib/kegiatan-form";
import {
  ConfirmActionDialog,
  ResultFeedbackDialog,
} from "@/components/ui/action-dialog";
import { withFreshOnRevisit } from "@/components/ui/fresh-on-revisit";

type Nilai = {
  judul: string;
  tahun: string;
  sumberDana: string;
  dana: string;
  penulis: string;
  skema: string;
};

const KUNCI_NILAI: (keyof Nilai)[] = [
  "judul",
  "tahun",
  "sumberDana",
  "dana",
  "penulis",
  "skema",
];

export interface DataAwalPengabdian {
  id: number;
  judul: string;
  tahun: number | null;
  sumberDana: string | null;
  dana: number;
  penulis: string;
  skema: string | null;
}

export interface FormulirKegiatanProps {
  namaPenulisUtama?: string;
  draftKey?: string;
  kembaliHref?: string;
  awal?: DataAwalPengabdian;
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

function FieldHint({
  id,
  children,
}: {
  id?: string;
  children: React.ReactNode;
}) {
  return (
    <p
      id={id}
      className="flex items-start gap-1.5 pt-0.5 text-[13px] leading-[18px] text-[#444653]"
    >
      <Info className="mt-px size-[13px] shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

const inputClass =
  "h-11 rounded-lg border border-[#eaedff] bg-white px-3.5 py-3 text-sm text-[#131b2e] shadow-none placeholder:text-[#757684] focus-visible:border-[#1e40af] focus-visible:ring-1 focus-visible:ring-[#1e40af] disabled:cursor-not-allowed disabled:opacity-60";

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

export function FormulirKegiatan({
  namaPenulisUtama,
  draftKey,
  kembaliHref,
  awal: dataAwal,
}: FormulirKegiatanProps) {
  const router = useRouter();
  const modeEdit = dataAwal !== undefined;
  const kembali = kembaliHref ?? "/tridharma/pengabdian";
  const kunciDraf = modeEdit ? undefined : draftKey;

  const awal = React.useMemo<Nilai>(
    () =>
      dataAwal
        ? {
            judul: dataAwal.judul,
            tahun: dataAwal.tahun !== null ? String(dataAwal.tahun) : "",
            sumberDana: dataAwal.sumberDana ?? "",
            dana: digitDana(String(Math.max(0, Math.trunc(dataAwal.dana)))),
            penulis: dataAwal.penulis,
            skema: dataAwal.skema ?? "",
          }
        : {
            judul: "",
            tahun: "",
            sumberDana: "",
            dana: "",
            penulis: namaPenulisUtama ? `${namaPenulisUtama}; ` : "",
            skema: "",
          },
    [dataAwal, namaPenulisUtama],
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
          const draf = JSON.parse(mentah) as Partial<
            Record<keyof Nilai, unknown>
          >;
          const pulih: Partial<Nilai> = {};
          for (const k of KUNCI_NILAI) {
            if (typeof draf[k] === "string") pulih[k] = draf[k] as string;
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
        const tidakBerubah = KUNCI_NILAI.every((k) => nilai[k] === awal[k]);
        if (tidakBerubah) {
          localStorage.removeItem(kunciDraf);
          return;
        }
        localStorage.setItem(kunciDraf, JSON.stringify(nilai));
        setPesanDraf(
          `Draf disimpan di perangkat ini pukul ${jamWib(new Date())} WIB.`,
        );
      } catch {
        // abaikan
      }
    }, 800);
    return () => window.clearTimeout(timer);
  }, [nilai, siap, awal, kunciDraf]);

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

  const { penulis, duplikat } = React.useMemo(
    () => parsePenulis(nilai.penulis),
    [nilai.penulis],
  );
  const kebanyakan = penulis.length > PENULIS_MAKS;

  async function kirimPengabdian() {
    if (submitting) return;
    setSubmitting(true);
    setConfirmEditOpen(false);

    try {
      const payload = {
        jenis: "pengabdian" as const,
        judul: nilai.judul.trim(),
        tahun: Number(nilai.tahun),
        ...(!dataAwal || nilai.skema !== awal.skema
          ? { skema: nilai.skema.trim() || null }
          : {}),
        sumber_dana: nilai.sumberDana.trim() || null,
        dana_nominal: Number(nilai.dana) || 0,
        tim: penulis.map((p) => p.nama).join("; "),
      };

      const res = await fetch(
        dataAwal
          ? `/api/tridarma/kegiatan/${dataAwal.id}`
          : "/api/tridarma/kegiatan",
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
        const pesan = body?.message ?? "Gagal menyimpan data pengabdian.";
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
          ? "Perubahan pengabdian berhasil disimpan."
          : "Pengabdian berhasil disimpan.");
      setSukses(pesan);
      setFeedback({
        variant: "success",
        title: dataAwal
          ? "Perubahan pengabdian disimpan"
          : "Pengabdian berhasil disimpan",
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

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    setError(null);
    setSukses(null);

    if (penulis.length === 0) {
      const pesan = "Isi minimal satu nama penulis.";
      setError(pesan);
      return;
    }
    if (duplikat.length > 0) {
      const pesan = `Nama penulis ganda: ${duplikat.join(", ")}. Tulis setiap nama satu kali.`;
      setError(pesan);
      return;
    }
    if (kebanyakan) {
      const pesan = `Penulis maksimal ${PENULIS_MAKS} orang.`;
      setError(pesan);
      return;
    }

    if (dataAwal) {
      setConfirmEditOpen(true);
      return;
    }

    void kirimPengabdian();
  };

  function handleFeedbackClose() {
    const wasSuccess = feedback?.variant === "success";
    setFeedback(null);
    if (wasSuccess) {
      router.push(kembali);
      router.refresh();
    }
  }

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
              Lihat daftar pengabdian
            </Link>
          </div>
        )}

        <div className="flex items-center rounded-xl bg-white px-8 py-7 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <h1
            className={cn(
              headingFont,
              "text-[28px] font-bold leading-9 tracking-[-0.7px] text-[#131b2e]",
            )}
          >
            {modeEdit ? "Edit Data Pengabdian" : "Formulir Data Pengabdian"}
          </h1>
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
              <RequiredLabel htmlFor="judul">Judul Pengabdian</RequiredLabel>
              <Input
                id="judul"
                name="judul"
                required
                maxLength={JUDUL_MAKS}
                value={nilai.judul}
                onChange={(e) => ubah("judul", e.target.value)}
                aria-describedby="judul-bantuan"
                placeholder="Masukkan judul pengabdian"
                className={inputClass}
              />
              <FieldHint id="judul-bantuan">
                Gunakan huruf kapital sesuai pedoman EYD standar publikasi
                ilmiah.
              </FieldHint>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <RequiredLabel htmlFor="tahun">Tahun Pengabdian</RequiredLabel>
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
                <Label htmlFor="skema" className="text-sm font-semibold leading-5 text-[#131b2e]">
                  Skema Pengabdian
                </Label>
                <Input
                  id="skema"
                  name="skema"
                  maxLength={255}
                  value={nilai.skema}
                  onChange={(e) => ubah("skema", e.target.value)}
                  placeholder="Contoh: Pengabdian kepada Masyarakat Internal"
                  className={inputClass}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <RequiredLabel htmlFor="sumberDana">
                  Sumber Pendanaan
                </RequiredLabel>
                <Input
                  id="sumberDana"
                  name="sumberDana"
                  required
                  maxLength={SUMBER_DANA_MAKS}
                  value={nilai.sumberDana}
                  onChange={(e) => ubah("sumberDana", e.target.value)}
                  placeholder="Contoh: Hibah Riset Internal UPI"
                  className={inputClass}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <RequiredLabel htmlFor="dana">
                  Nilai Dana Disetujui
                </RequiredLabel>
                <Input
                  id="dana"
                  name="dana"
                  inputMode="numeric"
                  autoComplete="off"
                  required
                  value={tampilDana(nilai.dana)}
                  onChange={(e) => ubah("dana", digitDana(e.target.value))}
                  placeholder="Rp 45.000.000"
                  className={inputClass}
                />
              </div>
            </div>
          </fieldset>
        </section>

        <section className={cardClass}>
          <h2
            className={cn(
              headingFont,
              "mb-6 text-xl font-bold leading-7 text-[#131b2e]",
            )}
          >
            Tim Pelaksana
          </h2>

          <fieldset
            disabled={submitting}
            className="m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0"
          >
            <InputPenulis
              nilai={nilai.penulis}
              onChange={(v) => ubah("penulis", v)}
              periksa
              jarak="mt-0"
              className={inputClass}
              catatan="Nama pertama dicatat sebagai ketua. Pastikan nama Anda sesuai profil dosen SINTA tercantum di dalam tim."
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
              {modeEdit ? "Simpan Perubahan" : "Simpan Pengabdian"}
              <Send className="size-3.5" aria-hidden="true" />
            </>
          )}
        </Button>
      </div>

      <ConfirmActionDialog
        open={confirmEditOpen}
        loading={submitting}
        title="Simpan perubahan pengabdian?"
        description="Perubahan pada data pengabdian ini akan disimpan."
        onCancel={() => setConfirmEditOpen(false)}
        onConfirm={() => void kirimPengabdian()}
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

export default withFreshOnRevisit(FormulirKegiatan);
