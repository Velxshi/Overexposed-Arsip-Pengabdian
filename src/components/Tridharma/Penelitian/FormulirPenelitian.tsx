"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import InputPenulis, { parsePenulis } from "@/components/Tridharma/InputPenulis";
import { toastTambah } from "@/components/Tridharma/toast-tambah";

type Anggota = { tipe: "Dosen" | "Mahasiswa"; nama: string };

type Awal = {
  id: number;
  judul: string;
  tahun: number | null;
  skema: string | null;
  sumberDana: string | null;
  dana: number;
  anggota: Anggota[];
};

type Props = {
  ketua: { nama: string; nip: string | null; role: string };
  awal?: Awal;
  readOnly: boolean;
  opsiSkema: string[];
  backHref: string;
};

const inputClass =
  "h-11 w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] px-4 text-sm text-[var(--color-text-ink)] outline-none placeholder:text-[var(--color-text-secondary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary-strong)]/40 disabled:cursor-default disabled:opacity-100 disabled:text-[var(--color-text-ink)]";
const cardClass =
  "rounded-xl bg-[var(--color-bg-surface)] p-6 border border-[var(--color-border-strong)] shadow-sm";

function Field({
  id,
  label,
  hint,
  className,
  children,
}: {
  id: string;
  label: string;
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
        {label} <span className="text-[var(--color-danger-solid)]">*</span>
      </label>
      {children}
      {hint && (
        <p className="text-xs leading-4 text-[var(--color-text-ink)]">{hint}</p>
      )}
    </div>
  );
}

export default function FormulirPenelitian({
  ketua,
  awal,
  readOnly,
  opsiSkema,
  backHref,
}: Props) {
  const router = useRouter();
  const modeEdit = awal !== undefined && !readOnly;
  const [penulisTeks, setPenulisTeks] = React.useState(
    awal
      ? [ketua.nama, ...awal.anggota.map((a) => a.nama)].join("; ")
      : `${ketua.nama}; `,
  );
  const [status, setStatus] = React.useState<{
    ok: boolean;
    pesan: string;
  } | null>(null);
  const [mengirim, setMengirim] = React.useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (readOnly || mengirim) return;
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => String(fd.get(k) ?? "").trim();
    const tahun = Number.parseInt(get("tahun"), 10);
    const dana = Number(get("dana"));

    if (!Number.isFinite(tahun) || tahun < 1900 || tahun > 2100) {
      setStatus({
        ok: false,
        pesan: "Tahun penelitian harus berupa angka tahun yang valid.",
      });
      return;
    }
    if (!Number.isFinite(dana) || dana < 0) {
      setStatus({
        ok: false,
        pesan: "Nilai dana harus berupa angka (rupiah), tidak boleh negatif.",
      });
      return;
    }

    const daftarPenulis = parsePenulis(penulisTeks);
    if (daftarPenulis.length === 0) {
      setStatus({
        ok: false,
        pesan:
          "Isi minimal satu penulis. Pisahkan beberapa penulis dengan titik koma (;).",
      });
      return;
    }

    const payload = {
      jenis: "penelitian" as const,
      judul: get("judul"),
      tahun,
      skema: get("skema") || null,
      sumber_dana: get("sumberDana") || null,
      dana_nominal: dana,
      tim: daftarPenulis.join("; "),
    };

    setMengirim(true);
    setStatus(null);

    try {
      const res = await fetch(
        awal ? `/api/tridarma/kegiatan/${awal.id}` : "/api/tridarma/kegiatan",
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
        setStatus({
          ok: false,
          pesan: body?.message ?? "Gagal menyimpan data penelitian.",
        });
        setMengirim(false);
        return;
      }

      setStatus({
        ok: true,
        pesan: body?.message ?? "Penelitian berhasil disimpan.",
      });
      setMengirim(false);

      if (!awal) {
        toastTambah(body, "Penelitian berhasil disimpan.");
        router.push(backHref);
        router.refresh();
      } else {
        router.refresh();
      }
    } catch {
      setStatus({
        ok: false,
        pesan:
          "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.",
      });
      setMengirim(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6 px-6 pt-4">
      <section className={cardClass}>
        <h1 className="font-heading text-[28px] font-bold leading-9 tracking-[-0.7px] text-[var(--color-text-ink)]">
          {readOnly
            ? "Detail Data Penelitian"
            : modeEdit
              ? "Edit Data Penelitian"
              : "Formulir Data Penelitian"}
        </h1>
        {!readOnly && (
          <p className="mt-1 text-sm text-[var(--color-text-ink)]">
            {modeEdit
              ? "Perubahan langsung tersimpan melalui API /api/tridarma/kegiatan/[id]."
              : "Data yang Anda simpan langsung dikirim ke API /api/tridarma/kegiatan."}
          </p>
        )}
      </section>

      <section className={cardClass}>
        <h2 className="font-heading text-xl font-semibold text-[var(--color-text-ink)]">
          Informasi Utama
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
          <Field
            id="judul"
            label="Judul Penelitian"
            hint={
              readOnly
                ? undefined
                : "Gunakan huruf kapital sesuai pedoman EYD standar publikasi ilmiah."
            }
            className="md:col-span-2"
          >
            <input
              id="judul"
              name="judul"
              required
              maxLength={500}
              defaultValue={awal?.judul}
              disabled={readOnly}
              placeholder="Judul lengkap penelitian"
              className={inputClass}
            />
          </Field>
          <Field id="tahun" label="Tahun Penelitian">
            <input
              id="tahun"
              name="tahun"
              type="number"
              inputMode="numeric"
              min={1900}
              max={2100}
              required
              defaultValue={awal?.tahun ?? undefined}
              disabled={readOnly}
              placeholder="2024"
              className={inputClass}
            />
          </Field>
          <Field id="skema" label="Skema/Jenis Penelitian">
            <input
              id="skema"
              name="skema"
              list="opsi-skema"
              required
              maxLength={255}
              defaultValue={awal?.skema ?? ""}
              disabled={readOnly}
              placeholder="Contoh: Penelitian Terapan Kompetitif"
              className={inputClass}
            />
            <datalist id="opsi-skema">
              {opsiSkema.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </Field>
          <Field id="sumberDana" label="Sumber Pendanaan">
            <input
              id="sumberDana"
              name="sumberDana"
              required
              maxLength={100}
              defaultValue={awal?.sumberDana ?? ""}
              disabled={readOnly}
              placeholder="Contoh: Hibah Riset Internal UPI"
              className={inputClass}
            />
          </Field>
          <Field id="dana" label="Nilai Dana Disetujui (Rp)">
            <input
              id="dana"
              name="dana"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              required
              defaultValue={awal?.dana ?? undefined}
              disabled={readOnly}
              placeholder="45000000"
              className={inputClass}
            />
          </Field>
        </div>
      </section>

      <section className={cardClass}>
        <h2 className="font-heading text-xl font-semibold text-[var(--color-text-ink)]">
          Tim Pelaksana
        </h2>
        <InputPenulis
          nilai={penulisTeks}
          onChange={setPenulisTeks}
          terkunci={readOnly}
          className={inputClass}
          catatan="Nama pertama dicatat sebagai ketua. Pastikan nama Anda sesuai profil dosen SINTA tercantum di dalam tim."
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

      <div className="sticky bottom-0 -mx-6 flex items-center justify-between gap-3 border-t border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] px-6 py-4 shadow-sm">
        <Link
          href={backHref}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-text-ink)] hover:text-[var(--color-text-ink)]"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {readOnly ? "Kembali ke Direktori" : "Batal / Kembali ke Direktori"}
        </Link>
        {!readOnly && (
          <button
            type="submit"
            disabled={mengirim}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--color-primary-strong)] px-5 text-sm font-semibold text-[var(--color-text-inverse)] hover:bg-[var(--color-primary)] disabled:opacity-60"
          >
            {mengirim
              ? "Menyimpan..."
              : modeEdit
                ? "Simpan Perubahan"
                : "Simpan Penelitian"}
            <Send className="size-4" aria-hidden />
          </button>
        )}
      </div>
    </form>
  );
}