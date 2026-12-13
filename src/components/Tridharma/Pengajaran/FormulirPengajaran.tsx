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
  Paperclip,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  ConfirmActionDialog,
  ResultFeedbackDialog,
} from "@/components/ui/action-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  BERKAS_JUDUL_MAKS,
  JENIS_BERKAS_OPSI,
  SEMESTER_OPSI,
  tahunAjaranSekarang,
  validasiJudulBerkasOpsional,
  type JenisBerkas,
  type Semester,
} from "@/lib/pengajaran-config";
import { withFreshOnRevisit } from "@/components/ui/fresh-on-revisit";

/* ---------- Gaya bersama (mengikuti formulir Tridharma lain) ---------- */

const inputClass =
  "h-11 rounded-lg border border-[var(--color-tint-secondary)] bg-[var(--color-bg-surface)] px-3.5 py-3 text-sm text-[var(--color-text-ink)] shadow-none placeholder:text-[var(--color-text-muted)] focus-visible:border-[var(--color-primary-strong)] focus-visible:ring-1 focus-visible:ring-[var(--color-primary-strong)] disabled:cursor-not-allowed disabled:opacity-60";
const selectClass = cn(
  inputClass,
  "w-full appearance-none pr-10 outline-none focus-visible:outline-none",
);
const cardClass =
  "rounded-xl bg-[var(--color-bg-surface)] p-8 shadow-[0_1px_2px_rgba(0,0,0,0.05)]";
const headingFont = "font-[family-name:var(--font-lexend)]";

function Wajib({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <Label htmlFor={htmlFor} className="gap-1 text-sm font-semibold leading-5 text-[var(--color-text-ink)]">
      {children}
      <span className="font-bold text-[var(--color-danger-solid)]">*</span>
    </Label>
  );
}

function Opsional({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <Label htmlFor={htmlFor} className="text-sm font-semibold leading-5 text-[var(--color-text-ink)]">
      {children}
    </Label>
  );
}

function PilihanSelect({
  id,
  value,
  onChange,
  placeholder,
  children,
  disabled,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  children: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <div className="relative">
      <select
        id={id}
        name={id}
        required
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={selectClass}
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--color-text-secondary)]"
        aria-hidden
      />
    </div>
  );
}

/* ---------- Kerangka formulir + pengiriman ke API ---------- */

type KerangkaProps = {
  judul: string;
  judulKartu: string;
  endpoint: string; // contoh: /api/tridarma/pengajaran/kelas
  id?: number; // ada = mode edit (PATCH)
  kembaliHref: string;
  kembaliLabel: string;
  tombolSimpan: string;
  pesanSukses: string;
  /** Mengembalikan payload JSON, atau string berisi pesan kesalahan validasi. */
  bangunPayload: () => Record<string, unknown> | string;
  children: (submitting: boolean) => React.ReactNode;
  /** Kartu tambahan di bawah kartu utama (opsional). */
  kartuTambahan?: React.ReactNode;
  /**
   * Langkah lanjutan setelah simpan berhasil (boleh async), mis. mengirim berkas satu per satu.
   * Boleh mengubah tujuan, pesan sukses, atau memberi peringatan.
   */
  sesudahBerhasil?: (body: { data?: { id?: number } }) => Promise<HasilLanjutan | void>;
};

type HasilLanjutan = { href?: string; pesan?: string; peringatan?: string };

function Kerangka({
  judul,
  judulKartu,
  endpoint,
  id,
  kembaliHref,
  kembaliLabel,
  tombolSimpan,
  pesanSukses,
  bangunPayload,
  children,
  kartuTambahan,
  sesudahBerhasil,
}: KerangkaProps) {
  const router = useRouter();
  const modeEdit = id !== undefined;
  const [submitting, setSubmitting] = React.useState(false);
  const [pendingPayload, setPendingPayload] = React.useState<Record<
    string,
    unknown
  > | null>(null);
  const [feedback, setFeedback] = React.useState<{
    variant: "success" | "error";
    title: string;
    message: string;
    targetHref?: string;
  } | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const errorRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [error]);

  async function kirimPengajaran(payload: Record<string, unknown>) {
    setSubmitting(true);
    setPendingPayload(null);
    try {
      const res = await fetch(modeEdit ? `${endpoint}/${id}` : endpoint, {
        method: modeEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await res.json().catch(() => null)) as {
        message?: string;
        data?: { id?: number };
      } | null;
      if (!res.ok) {
        const pesan = body?.message ?? "Gagal menyimpan data.";
        setError(pesan);
        return;
      }
      let href = kembaliHref;
      let pesan = body?.message ?? pesanSukses;
      let peringatan: string | undefined;
      if (body && sesudahBerhasil) {
        const lanjut = await sesudahBerhasil(body);
        if (lanjut?.href) href = lanjut.href;
        if (lanjut?.pesan) pesan = lanjut.pesan;
        peringatan = lanjut?.peringatan;
      }
      setFeedback({
        variant: "success",
        title: modeEdit ? "Perubahan berhasil disimpan" : "Berhasil disimpan",
        message: peringatan ?? pesan,
        targetHref: href,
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

    const payload = bangunPayload();
    if (typeof payload === "string") {
      setError(payload);
      return;
    }

    if (modeEdit) {
      setPendingPayload(payload);
      return;
    }

    void kirimPengajaran(payload);
  };

  function handleFeedbackClose() {
    const targetHref = feedback?.targetHref;
    const wasSuccess = feedback?.variant === "success";
    setFeedback(null);
    if (wasSuccess && targetHref) {
      router.push(targetHref);
      router.refresh();
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-busy={submitting}
      className="flex w-full flex-1 flex-col justify-between bg-[var(--color-bg-page,transparent)]"
    >
      <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-6 px-4 py-6 sm:px-8">
        <div className="flex flex-wrap items-center gap-4 rounded-xl bg-[var(--color-bg-surface)] px-8 py-7 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <h1
            className={cn(
              headingFont,
              "text-[28px] font-bold leading-9 tracking-[-0.7px] text-[var(--color-text-ink)]",
            )}
          >
            {judul}
          </h1>
        </div>

        {error && (
          <div ref={errorRef}>
            <Alert
              variant="destructive"
              className="relative border-[var(--color-danger-solid)]/30 bg-[var(--color-danger-bg)] pr-12 text-[var(--color-danger-solid)]"
            >
              <AlertCircle className="size-4" />
              <AlertTitle className="font-semibold">Gagal menyimpan</AlertTitle>
              <AlertDescription className="text-[var(--color-danger-solid)]/90">{error}</AlertDescription>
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

        <section className={cardClass}>
          <h2 className={cn(headingFont, "mb-6 text-xl font-bold leading-7 text-[var(--color-text-ink)]")}>
            {judulKartu}
          </h2>
          <fieldset disabled={submitting} className="m-0 flex min-w-0 flex-col gap-6 border-0 p-0">
            {children(submitting)}
          </fieldset>
        </section>

        {kartuTambahan && (
          <fieldset disabled={submitting} className="m-0 min-w-0 border-0 p-0">
            {kartuTambahan}
          </fieldset>
        )}
      </div>

      <div className="sticky bottom-0 z-20 mt-auto flex min-h-20 flex-wrap items-center justify-between gap-4 border-t border-[var(--color-border-default)] bg-[var(--color-bg-surface)]/95 px-4 py-3 shadow-[0_-4px_16px_rgba(11,42,76,0.06)] backdrop-blur-[6px] sm:px-8">
        <Link
          href={kembaliHref}
          className="inline-flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-tint-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-strong)]"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {kembaliLabel}
        </Link>

        <Button
          type="submit"
          disabled={submitting}
          className="min-h-11 min-w-[164px] gap-1.5 rounded-lg bg-[var(--color-primary-strong)] px-5 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm hover:bg-[var(--color-primary)] disabled:opacity-80"
        >
          {submitting ? (
            <>
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              Menyimpan...
            </>
          ) : (
            <>
              {tombolSimpan}
              <Send className="size-3.5" aria-hidden="true" />
            </>
          )}
        </Button>
      </div>

      <ConfirmActionDialog
        open={pendingPayload !== null}
        loading={submitting}
        title={`Simpan perubahan?`}
        description="Perubahan pada data pengajaran ini akan disimpan."
        onCancel={() => setPendingPayload(null)}
        onConfirm={() => {
          if (pendingPayload) void kirimPengajaran(pendingPayload);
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

/* ---------- Lampiran berkas saat menambah kelas ---------- */

type BarisBerkas = { key: number; jenis: string; judul: string; link: string; fokus: boolean };

function LampiranBerkas({
  baris,
  setBaris,
  nextKey,
}: {
  baris: BarisBerkas[];
  setBaris: React.Dispatch<React.SetStateAction<BarisBerkas[]>>;
  nextKey: React.MutableRefObject<number>;
}) {
  const tambah = (jenis: string) =>
    setBaris((b) => [...b, { key: nextKey.current++, jenis, judul: "", link: "", fokus: true }]);
  const ubah = (key: number, patch: Partial<BarisBerkas>) =>
    setBaris((b) => b.map((x) => (x.key === key ? { ...x, ...patch, fokus: false } : x)));

  return (
    <section className={cardClass}>
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <Paperclip className="size-5 text-[var(--color-primary-strong)]" aria-hidden />
        <h2 className={cn(headingFont, "text-xl font-bold leading-7 text-[var(--color-text-ink)]")}>
          Berkas Pengajaran
        </h2>
        <span className="rounded-full bg-[var(--color-tint-secondary)] px-2.5 py-0.5 text-[11px] font-bold tracking-[0.44px] text-[var(--color-primary-strong)]">
          Opsional
        </span>
      </div>
      <p className="mb-5 text-[13px] leading-[18px] text-[var(--color-text-secondary)]">
        Lampirkan link RPS, slide, soal ujian, dan lainnya sekarang supaya tidak perlu membuka kelasnya lagi.
        Bisa juga dilewati dan ditambahkan nanti dari halaman detail kelas.
      </p>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Tambah berkas cepat">
        <span className="text-xs font-semibold text-[var(--color-text-secondary)]">Tambah cepat:</span>
        {JENIS_BERKAS_OPSI.map((j) => (
          <button
            key={j}
            type="button"
            onClick={() => tambah(j)}
            className="inline-flex h-8 items-center gap-1 rounded-full bg-[var(--color-tint-primary)] px-3 text-xs font-semibold text-[var(--color-primary-strong)] hover:bg-[var(--color-tint-secondary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-strong)]"
          >
            <Plus className="size-3" aria-hidden />
            {j}
          </button>
        ))}
      </div>

      {baris.length > 0 && (
        <ul className="mt-5 flex flex-col gap-3">
          {baris.map((b, i) => (
            <li
              key={b.key}
              className="grid gap-3 rounded-lg bg-[var(--color-tint-primary)] p-3 sm:grid-cols-[150px_1fr_1.4fr_auto] sm:items-start"
            >
              <div className="relative">
                <select
                  aria-label={`Jenis berkas ${i + 1}`}
                  value={b.jenis}
                  onChange={(e) => ubah(b.key, { jenis: e.target.value })}
                  className={selectClass}
                >
                  <option value="" disabled>
                    Jenis
                  </option>
                  {JENIS_BERKAS_OPSI.map((j) => (
                    <option key={j} value={j}>
                      {j}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--color-text-secondary)]"
                  aria-hidden
                />
              </div>
              <div className="flex flex-col gap-1">
                <Input
                  aria-label={`Judul berkas ${i + 1} (opsional)`}
                  maxLength={BERKAS_JUDUL_MAKS}
                  value={b.judul}
                  onChange={(e) => ubah(b.key, { judul: e.target.value })}
                  placeholder={`Judul (opsional, maks. ${BERKAS_JUDUL_MAKS} karakter)`}
                  aria-invalid={Boolean(validasiJudulBerkasOpsional(b.judul))}
                  className={cn(
                    inputClass,
                    validasiJudulBerkasOpsional(b.judul) &&
                      "border-[var(--color-danger-solid)] focus-visible:border-[var(--color-danger-solid)] focus-visible:ring-[var(--color-danger-solid)]",
                  )}
                />
                {validasiJudulBerkasOpsional(b.judul) && (
                  <p className="text-[11px] font-medium leading-4 text-[var(--color-danger-solid)]">
                    {validasiJudulBerkasOpsional(b.judul)}
                  </p>
                )}
              </div>
              <Input
                aria-label={`Link berkas ${i + 1}`}
                inputMode="url"
                autoFocus={b.fokus}
                value={b.link}
                onChange={(e) => ubah(b.key, { link: e.target.value })}
                placeholder="https://drive.google.com/..."
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setBaris((x) => x.filter((r) => r.key !== b.key))}
                aria-label={`Hapus baris berkas ${i + 1}`}
                title="Hapus baris"
                className="flex size-11 items-center justify-center rounded-lg text-[var(--color-danger-solid)] hover:bg-[var(--color-bg-surface)]"
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => tambah("")}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--color-tint-secondary)] px-4 text-sm font-semibold text-[var(--color-primary-strong)] hover:bg-[var(--color-tint-sky)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-strong)]"
        >
          <Plus className="size-4" aria-hidden />
          Tambah Berkas Lain
        </button>
        <p className="flex items-center gap-1.5 text-[13px] leading-[18px] text-[var(--color-text-secondary)]">
          <CheckCircle2 className="size-[13px] shrink-0 text-[var(--color-success-text)]" aria-hidden />
          Berkas tidak diunggah. Cukup tempel link dan pastikan aksesnya sudah dibagikan.
        </p>
      </div>
    </section>
  );
}

/* ---------- Formulir Kelas ---------- */

export interface OpsiMatkul {
  id: number;
  kode: string;
  nama: string;
  sks: number;
}

function FormulirKelasInner({
  matkul,
  awal,
  kembaliHref,
}: {
  matkul: OpsiMatkul[];
  awal?: { id: number; matkul_id: number; tahun_ajaran: string; semester: Semester };
  kembaliHref?: string;
}) {
  const [matkulId, setMatkulId] = React.useState(awal ? String(awal.matkul_id) : "");
  const [tahun, setTahun] = React.useState(awal?.tahun_ajaran ?? tahunAjaranSekarang());
  const [semester, setSemester] = React.useState<string>(awal?.semester ?? "");
  const [baris, setBaris] = React.useState<BarisBerkas[]>([]);
  const nextKey = React.useRef(1);
  const modeEdit = awal !== undefined;

  // Edit kembali ke detail kelas itu. Tambah baru menuju detail kelas yang baru dibuat (lihat sesudahBerhasil).
  const tujuanKembali =
    kembaliHref ?? (awal ? `/tridharma/pengajaran/kelas/${awal.id}` : "/tridharma/pengajaran");

  // Baris yang benar-benar kosong diabaikan; baris yang sebagian terisi harus dilengkapi
  const barisTerisi = baris.filter((b) => b.jenis || b.judul.trim() || b.link.trim());

  return (
    <Kerangka
      judul={modeEdit ? "Edit Kelas" : "Tambah Kelas"}
      judulKartu="Informasi Kelas"
      endpoint="/api/tridarma/pengajaran/kelas"
      id={awal?.id}
      kembaliHref={tujuanKembali}
      kembaliLabel={modeEdit ? "Batal / Kembali ke Detail Kelas" : "Batal / Kembali ke Daftar Kelas"}
      tombolSimpan={
        modeEdit
          ? "Simpan Perubahan"
          : barisTerisi.length > 0
            ? `Simpan Kelas & ${barisTerisi.length} Berkas`
            : "Simpan Kelas"
      }
      pesanSukses="Kelas berhasil disimpan."
      sesudahBerhasil={async (body) => {
        const kelasId = body.data?.id;
        if (modeEdit || !kelasId) return;
        const href = `/tridharma/pengajaran/kelas/${kelasId}`;
        if (barisTerisi.length === 0) return { href };

        // Kelas sudah tersimpan; berkas dikirim satu per satu lewat endpoint berkas yang sudah ada.
        let berhasil = 0;
        const gagal: string[] = [];
        for (const b of barisTerisi) {
          try {
            const res = await fetch("/api/tridarma/pengajaran/berkas_pengajaran", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                kelas_id: kelasId,
                jenis: b.jenis,
                judul: b.judul.trim() || null,
                link: b.link.trim(),
              }),
            });
            if (res.ok) {
              berhasil++;
            } else {
              const err = (await res.json().catch(() => null)) as { message?: string } | null;
              gagal.push(`${b.jenis}: ${err?.message ?? "gagal disimpan"}`);
            }
          } catch {
            gagal.push(`${b.jenis}: tidak dapat terhubung ke server`);
          }
        }

        if (gagal.length === 0) {
          return { href, pesan: `Kelas dan ${berhasil} berkas berhasil ditambahkan.` };
        }
        return {
          href,
          peringatan: `Kelas tersimpan, tetapi ${gagal.length} dari ${barisTerisi.length} berkas gagal (${gagal.join("; ")}). Tambahkan ulang lewat tombol "Tambah Berkas" di halaman ini.`,
        };
      }}
      kartuTambahan={
        modeEdit ? undefined : <LampiranBerkas baris={baris} setBaris={setBaris} nextKey={nextKey} />
      }
      bangunPayload={() => {
        if (!matkulId) return "Pilih mata kuliah terlebih dahulu.";
        if (!/^\d{4}\/\d{4}$/.test(tahun.trim()))
          return "Tahun ajaran harus berformat YYYY/YYYY (contoh: 2025/2026).";
        if (!semester) return "Pilih semester Ganjil atau Genap.";

        // Berkas divalidasi di sini (sebelum kelas dibuat) supaya kelas tidak tersimpan kalau isiannya salah
        if (!modeEdit) {
          for (const [i, b] of barisTerisi.entries()) {
            if (!b.jenis) return `Berkas ke-${i + 1}: pilih jenis berkasnya.`;
            const galatJudul = validasiJudulBerkasOpsional(b.judul);
            if (galatJudul) {
              return `Berkas ke-${i + 1} (${b.jenis}): ${galatJudul}`;
            }
            if (!/^https?:\/\/\S+$/i.test(b.link.trim()))
              return `Berkas ke-${i + 1} (${b.jenis}): link harus berupa URL yang diawali http:// atau https://, atau hapus barisnya.`;
          }
        }
        return { matkul_id: Number(matkulId), tahun_ajaran: tahun.trim(), semester };
      }}
    >
      {() => (
        <>
          <div className="flex flex-col gap-1.5">
            <Wajib htmlFor="matkul_id">Mata Kuliah</Wajib>
            <PilihanSelect
              id="matkul_id"
              value={matkulId}
              onChange={setMatkulId}
              placeholder="Pilih mata kuliah"
            >
              {matkul.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.kode} - {m.nama} ({m.sks} SKS)
                </option>
              ))}
            </PilihanSelect>
            {matkul.length === 0 && (
              <p className="text-[13px] leading-[18px] text-[var(--color-text-secondary)]">
                Belum ada mata kuliah. Minta Kaprodi atau Staff Kaprodi menambahkannya di menu Mata Kuliah.
              </p>
            )}
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Wajib htmlFor="tahun_ajaran">Tahun Ajaran</Wajib>
              <Input
                id="tahun_ajaran"
                name="tahun_ajaran"
                required
                maxLength={9}
                value={tahun}
                onChange={(e) => setTahun(e.target.value)}
                placeholder="2025/2026"
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Wajib htmlFor="semester">Semester</Wajib>
              <PilihanSelect id="semester" value={semester} onChange={setSemester} placeholder="Pilih semester">
                {SEMESTER_OPSI.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </PilihanSelect>
            </div>
          </div>
        </>
      )}
    </Kerangka>
  );
}

/* ---------- Formulir Berkas ---------- */

function FormulirBerkasInner({
  kelasId,
  kelasLabel,
  awal,
}: {
  kelasId: number;
  /** Teks pengenal kelas, mis. "IF101 - Algoritma (2025/2026 Ganjil)". */
  kelasLabel: string;
  awal?: { id: number; jenis: JenisBerkas; judul: string; link: string; keterangan: string };
}) {
  const [jenis, setJenis] = React.useState<string>(awal?.jenis ?? "");
  const [judul, setJudul] = React.useState(awal?.judul ?? "");
  const [link, setLink] = React.useState(awal?.link ?? "");
  const [keterangan, setKeterangan] = React.useState(awal?.keterangan ?? "");
  const modeEdit = awal !== undefined;

  return (
    <Kerangka
      judul={modeEdit ? "Edit Berkas Pengajaran" : "Tambah Berkas Pengajaran"}
      judulKartu="Informasi Berkas"
      endpoint="/api/tridarma/pengajaran/berkas_pengajaran"
      id={awal?.id}
      kembaliHref={`/tridharma/pengajaran/kelas/${kelasId}`}
      kembaliLabel="Batal / Kembali ke Detail Kelas"
      tombolSimpan={modeEdit ? "Simpan Perubahan" : "Simpan Berkas"}
      pesanSukses="Berkas berhasil disimpan."
      bangunPayload={() => {
        if (!jenis) return "Pilih jenis berkas terlebih dahulu.";
        const galatJudul = validasiJudulBerkasOpsional(judul);
        if (galatJudul) return galatJudul;
        if (!/^https?:\/\/\S+$/i.test(link.trim()))
          return "Link harus berupa URL yang diawali http:// atau https://.";
        const dasar = {
          jenis,
          judul: judul.trim() || null,
          link: link.trim(),
          keterangan: keterangan.trim() || null,
        };
        // Saat tambah, kelas ditentukan dari halaman sebelumnya. Saat edit, berkas tetap di kelasnya.
        return modeEdit ? dasar : { kelas_id: kelasId, ...dasar };
      }}
    >
      {() => (
        <>
          <div className="flex flex-col gap-1.5">
            <Opsional htmlFor="kelas_info">Kelas</Opsional>
            <Input id="kelas_info" value={kelasLabel} readOnly disabled className={inputClass} />
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Wajib htmlFor="jenis">Jenis Berkas</Wajib>
              <PilihanSelect id="jenis" value={jenis} onChange={setJenis} placeholder="Pilih jenis berkas">
                {JENIS_BERKAS_OPSI.map((j) => (
                  <option key={j} value={j}>
                    {j}
                  </option>
                ))}
              </PilihanSelect>
            </div>
            <div className="flex flex-col gap-1.5">
              <Opsional htmlFor="judul">Judul</Opsional>
              <Input
                id="judul"
                name="judul"
                maxLength={BERKAS_JUDUL_MAKS}
                value={judul}
                onChange={(e) => setJudul(e.target.value)}
                placeholder={`Contoh: Kuis 1 Pertemuan 4 (maks. ${BERKAS_JUDUL_MAKS} karakter)`}
                aria-invalid={Boolean(validasiJudulBerkasOpsional(judul))}
                className={cn(
                  inputClass,
                  validasiJudulBerkasOpsional(judul) &&
                    "border-[var(--color-danger-solid)] focus-visible:border-[var(--color-danger-solid)] focus-visible:ring-[var(--color-danger-solid)]",
                )}
              />
              {validasiJudulBerkasOpsional(judul) && (
                <p className="text-xs font-medium text-[var(--color-danger-solid)]">
                  {validasiJudulBerkasOpsional(judul)}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Wajib htmlFor="link">Link Berkas</Wajib>
            <Input
              id="link"
              name="link"
              type="url"
              required
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://drive.google.com/..."
              className={inputClass}
            />
            <p className="flex items-center gap-1.5 pt-0.5 text-[13px] leading-[18px] text-[var(--color-text-secondary)]">
              <CheckCircle2 className="size-[13px] shrink-0 text-[var(--color-success-text)]" aria-hidden />
              Berkas tidak diunggah. Cukup tempel link (misalnya Google Drive) dan pastikan aksesnya sudah dibagikan.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <Opsional htmlFor="keterangan">Keterangan</Opsional>
            <textarea
              id="keterangan"
              name="keterangan"
              rows={3}
              maxLength={1000}
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Catatan singkat (opsional)"
              className={cn(inputClass, "h-auto min-h-[88px] w-full resize-y outline-none")}
            />
          </div>
        </>
      )}
    </Kerangka>
  );
}

/* ---------- Formulir Mata Kuliah ---------- */

function FormulirMatkulInner({
  awal,
}: {
  awal?: { id: number; kode: string; nama: string; sks: number };
}) {
  const [kode, setKode] = React.useState(awal?.kode ?? "");
  const [nama, setNama] = React.useState(awal?.nama ?? "");
  const [sks, setSks] = React.useState(awal ? String(awal.sks) : "");
  const modeEdit = awal !== undefined;

  return (
    <Kerangka
      judul={modeEdit ? "Edit Mata Kuliah" : "Tambah Mata Kuliah"}
      judulKartu="Informasi Mata Kuliah"
      endpoint="/api/tridarma/pengajaran/matkul"
      id={awal?.id}
      kembaliHref="/tridharma/pengajaran/matkul"
      kembaliLabel="Batal / Kembali ke Daftar Mata Kuliah"
      tombolSimpan={modeEdit ? "Simpan Perubahan" : "Simpan Mata Kuliah"}
      pesanSukses="Mata kuliah berhasil disimpan."
      bangunPayload={() => {
        if (!kode.trim()) return "Kode mata kuliah harus diisi.";
        if (!nama.trim()) return "Nama mata kuliah harus diisi.";
        if (!/^\d+$/.test(sks.trim())) return "SKS harus berupa bilangan bulat.";
        return { kode: kode.trim().toUpperCase(), nama: nama.trim(), sks: Number(sks) };
      }}
    >
      {() => (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Wajib htmlFor="kode">Kode</Wajib>
            <Input
              id="kode"
              name="kode"
              required
              maxLength={30}
              value={kode}
              onChange={(e) => setKode(e.target.value.toUpperCase())}
              placeholder="Contoh: RPL201"
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1.5 lg:col-span-2">
            <Wajib htmlFor="nama">Nama Mata Kuliah</Wajib>
            <Input
              id="nama"
              name="nama"
              required
              maxLength={200}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Rekayasa Perangkat Lunak"
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Wajib htmlFor="sks">SKS</Wajib>
            <Input
              id="sks"
              name="sks"
              type="number"
              inputMode="numeric"
              required
              min={1}
              max={24}
              value={sks}
              onChange={(e) => setSks(e.target.value)}
              placeholder="3"
              className={inputClass}
            />
          </div>
        </div>
      )}
    </Kerangka>
  );
}

export const FormulirKelas = withFreshOnRevisit(FormulirKelasInner);

export const FormulirBerkas = withFreshOnRevisit(FormulirBerkasInner);

export const FormulirMatkul = withFreshOnRevisit(FormulirMatkulInner);
