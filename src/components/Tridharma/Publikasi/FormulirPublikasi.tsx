"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import InputPenulis, { parsePenulis } from "@/components/Tridharma/InputPenulis";
import {
  ConfirmActionDialog,
  ResultFeedbackDialog,
} from "@/components/ui/action-dialog";
import { withFreshOnRevisit } from "@/components/ui/fresh-on-revisit";

const JENIS = ["Jurnal", "Conference Proceeding", "Prosiding", "Buku Chapter"];
const KUARTIL = ["Q1", "Q2", "Q3", "Q4"];
const AKREDITASI = ["Sinta 1", "Sinta 2", "Sinta 3", "Sinta 4", "Sinta 5", "Sinta 6"];

const inputClass =
  "h-11 w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] px-4 text-sm text-[var(--color-text-ink)] outline-none placeholder:text-[var(--color-text-secondary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary-strong)]/40";
const cardClass =
  "rounded-xl bg-[var(--color-bg-surface)] p-6 border border-[var(--color-border-strong)] shadow-sm";

function Field({
  id,
  label,
  required = true,
  hint,
  className,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label
        htmlFor={id}
        className="text-sm font-bold leading-5 text-[var(--color-text-ink)]"
      >
        {label}{" "}
        {required && <span className="text-[var(--color-danger-solid)]">*</span>}
      </label>
      {children}
      {hint && (
        <p className="text-xs leading-4 text-[var(--color-text-ink)]">{hint}</p>
      )}
    </div>
  );
}

type Awal = {
  id: number;
  judul: string;
  tahun: number | null;
  jurnal: string;
  jenis: string;
  kuartil: string;
  akreditasi: string;
  doi: string;
  penerbit: string;
  link: string;
  sitasi: number;
  penulis?: string;
};

const denganNilai = (opsi: string[], nilai?: string) =>
  nilai && !opsi.includes(nilai) ? [nilai, ...opsi] : opsi;

function FormulirPublikasiInner({
  ketua,
  awal,
}: {
  ketua: { nama: string; nip: string | null; role: string };
  awal?: Awal;
}) {
  const router = useRouter();
  const modeEdit = awal !== undefined;
  const [penulisTeks, setPenulisTeks] = React.useState(
    // Saat edit, isian kosong tetap kosong. Nama sendiri hanya mengisi awal saat menambah.
    awal ? (awal.penulis ?? "") : `${ketua.nama}; `,
  );
  const [status, setStatus] = React.useState<{
    ok: boolean;
    pesan: string;
  } | null>(null);
  const [mengirim, setMengirim] = React.useState(false);
  const [pendingPayload, setPendingPayload] = React.useState<Record<
    string,
    unknown
  > | null>(null);
  const [feedback, setFeedback] = React.useState<{
    variant: "success" | "error";
    title: string;
    message: string;
  } | null>(null);

  async function kirimPayload(payload: Record<string, unknown>) {
    setMengirim(true);
    setPendingPayload(null);
    setStatus(null);

    try {
      const res = await fetch(
        awal ? `/api/tridarma/publikasi/${awal.id}` : "/api/tridarma/publikasi",
        {
          method: awal ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const body = (await res.json().catch(() => null)) as {
        message?: string;
      } | null;

      if (!res.ok) {
        const pesan = body?.message ?? "Gagal menyimpan data publikasi.";
        setStatus({ ok: false, pesan });
        setMengirim(false);
        return;
      }

      const pesan =
        body?.message ??
        (awal
          ? "Perubahan publikasi berhasil disimpan."
          : "Publikasi berhasil disimpan.");
      setStatus({ ok: true, pesan });
      setMengirim(false);
      setFeedback({
        variant: "success",
        title: awal ? "Perubahan publikasi disimpan" : "Publikasi berhasil disimpan",
        message: pesan,
      });
    } catch {
      const pesan =
        "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.";
      setStatus({ ok: false, pesan });
      setMengirim(false);
    }
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (mengirim) return;

    const fd = new FormData(e.currentTarget);
    const get = (k: string) => String(fd.get(k) ?? "").trim();
    const tahun = Number.parseInt(get("tahun"), 10);

    if (!Number.isFinite(tahun) || tahun < 1900 || tahun > 2100) {
      const pesan = "Tahun terbit harus berupa angka tahun yang valid.";
      setStatus({ ok: false, pesan });
      return;
    }

    const daftarPenulis = parsePenulis(penulisTeks);
    if (!awal && daftarPenulis.length === 0) {
      const pesan =
        "Isi minimal satu penulis. Pisahkan beberapa penulis dengan titik koma (;).";
      setStatus({ ok: false, pesan });
      return;
    }

    const isian = {
      judul: get("judul"),
      tahun,
      jurnal: get("jurnal") || null,
      jenis: get("jenis") || null,
      kuartil: get("kuartil") || null,
      akreditasi: get("akreditasi") || null,
      doi: get("doi") || null,
      penerbit: get("penerbit") || null,
      link: get("link") || null,
      sitasi: Number(get("sitasi") || 0),
    };
    const berubah = awal
      ? Object.fromEntries(
          Object.entries(isian).filter(
            ([kunci, nilai]) =>
              nilai !==
              (awal[kunci as keyof typeof isian] ||
                (kunci === "sitasi" ? 0 : null)),
          ),
        )
      : isian;
    const payload = {
      ...berubah,
      ...(daftarPenulis.length > 0 && penulisTeks !== awal?.penulis
        ? { penulis: daftarPenulis.join("; ") }
        : {}),
    };

    if (awal && Object.keys(payload).length === 0) {
      const pesan = "Tidak ada perubahan untuk disimpan.";
      setStatus({ ok: false, pesan });
      return;
    }

    if (awal) {
      setPendingPayload(payload);
      return;
    }

    void kirimPayload(payload);
  }

  function handleFeedbackClose() {
    const wasSuccess = feedback?.variant === "success";
    setFeedback(null);
    if (wasSuccess) {
      router.push("/tridharma/publikasi");
      router.refresh();
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="flex w-full flex-1 flex-col justify-between bg-[var(--color-bg-page)]"
    >
      <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
      <section className={cardClass}>
        <h1 className="font-heading text-[28px] font-bold leading-9 tracking-[-0.7px] text-[var(--color-text-ink)]">
          {modeEdit ? "Edit Data Publikasi" : "Formulir Data Publikasi"}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-ink)]">
          {modeEdit
            ? "Perubahan langsung tersimpan melalui API /api/tridarma/publikasi/[id]."
            : "Data yang Anda simpan langsung dikirim ke API /api/tridarma/publikasi."}
        </p>
      </section>

      <section className={cardClass}>
        <h2 className="font-heading text-xl font-semibold text-[var(--color-text-ink)]">
          Informasi Utama
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
          <Field
            id="judul"
            label="Judul Publikasi"
            hint="Gunakan huruf kapital sesuai pedoman EYD standar publikasi ilmiah."
            className="md:col-span-2"
          >
            <input
              id="judul"
              name="judul"
              defaultValue={awal?.judul}
              required
              maxLength={500}
              placeholder="Judul lengkap publikasi"
              className={inputClass}
            />
          </Field>
          <Field id="tahun" label="Tahun Terbit">
            <input
              id="tahun"
              name="tahun"
              defaultValue={awal?.tahun ?? undefined}
              type="number"
              inputMode="numeric"
              min={1900}
              max={2100}
              required
              placeholder="2024"
              className={inputClass}
            />
          </Field>
          <Field id="jurnal" label="Nama Jurnal">
            <input
              id="jurnal"
              name="jurnal"
              defaultValue={awal?.jurnal}
              required
              maxLength={255}
              placeholder="Nama jurnal / prosiding"
              className={inputClass}
            />
          </Field>
          <Field id="jenis" label="Jenis Paper">
            <select
              id="jenis"
              name="jenis"
              required
              defaultValue={awal?.jenis ?? ""}
              className={inputClass}
            >
              <option value="" disabled>
                Pilih jenis paper
              </option>
              {denganNilai(JENIS, awal?.jenis).map((j) => (
                <option key={j} value={j}>
                  {j}
                </option>
              ))}
            </select>
          </Field>
          <Field id="kuartil" label="Kuartil (Scopus)" required={false}>
            <select id="kuartil" name="kuartil" defaultValue={awal?.kuartil ?? ""} className={inputClass}>
              <option value="">Tidak ada</option>
              {denganNilai(KUARTIL, awal?.kuartil).map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </Field>
          <Field id="akreditasi" label="Akreditasi SINTA" required={false}>
            <select id="akreditasi" name="akreditasi" defaultValue={awal?.akreditasi ?? ""} className={inputClass}>
              <option value="">Tidak ada</option>
              {denganNilai(AKREDITASI, awal?.akreditasi).map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </Field>
          <Field id="doi" label="Tautan DOI" required={false}>
            <input
              id="doi"
              name="doi"
              defaultValue={awal?.doi}
              maxLength={150}
              placeholder="10.xxxx/xxxxx (opsional)"
              className={inputClass}
            />
          </Field>
          <Field id="penerbit" label="Penerbit" required={false}>
            <input id="penerbit" name="penerbit" defaultValue={awal?.penerbit} maxLength={200} placeholder="Nama penerbit" className={inputClass} />
          </Field>
          <Field id="link" label="Link Publikasi" required={false}>
            <input id="link" name="link" type="url" defaultValue={awal?.link} placeholder="https://..." className={inputClass} />
          </Field>
          <Field id="sitasi" label="Jumlah Sitasi" required={false}>
            <input id="sitasi" name="sitasi" type="number" inputMode="numeric" min={0} step={1} defaultValue={awal?.sitasi ?? 0} className={inputClass} />
          </Field>
        </div>
      </section>

      <section className={cardClass}>
        <h2 className="font-heading text-xl font-semibold text-[var(--color-text-ink)]">
          Tim Penulis
        </h2>
        <InputPenulis
          nilai={penulisTeks}
          onChange={setPenulisTeks}
          wajib={!modeEdit}
          className={inputClass}
        />
      </section>

      {status && (
        <p
          role="status"
          className={cn(
            "rounded-lg px-4 py-3 text-sm",
            status.ok
              ? "bg-[var(--color-success-bg)] text-[var(--color-success-text)]"
              : "bg-[var(--color-danger-bg)] text-[var(--color-danger-solid)]",
          )}
        >
          {status.pesan}
        </p>
      )}
      </div>

      <div className="sticky bottom-0 z-20 mt-auto flex min-h-20 flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border-strong)] bg-[var(--color-bg-surface)]/95 px-4 py-3 shadow-[0_-4px_16px_rgba(11,42,76,0.06)] backdrop-blur-[6px] sm:px-8">
        <Link
          href="/tridharma/publikasi"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[var(--color-text-ink)] hover:bg-[var(--color-tint-primary)]"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Batal / Kembali ke Direktori
        </Link>
        <button
          type="submit"
          disabled={mengirim}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--color-primary-strong)] px-5 text-sm font-semibold text-[var(--color-text-inverse)] hover:bg-[var(--color-primary)] disabled:opacity-60"
        >
          {mengirim
            ? "Menyimpan..."
            : modeEdit
              ? "Simpan Perubahan"
              : "Simpan Publikasi"}
          <Send className="size-4" aria-hidden="true" />
        </button>
      </div>

      <ConfirmActionDialog
        open={pendingPayload !== null}
        loading={mengirim}
        title="Simpan perubahan publikasi?"
        description="Perubahan pada data publikasi ini akan disimpan."
        onCancel={() => setPendingPayload(null)}
        onConfirm={() => {
          if (pendingPayload) void kirimPayload(pendingPayload);
        }}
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

export default withFreshOnRevisit(FormulirPublikasiInner);
