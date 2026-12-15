"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronDown, ExternalLink, FileText, Info, Link2, Lock, Send, Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";
import { ConfirmActionDialog, ResultFeedbackDialog } from "@/components/ui/action-dialog";
import { withFreshOnRevisit } from "@/components/ui/fresh-on-revisit";

/* ---------- Tipe ---------- */

export type KategoriOption = {
  id: number;
  kode: string;
  nama: string;
  retensiAktif: number;
  retensiInaktif: number;
};

export type Values = {
  judul: string;
  kategoriId: string;
  tanggalArsip: string;
  nomorArsip: string;
  nomorSurat: string;
  linkBerkas: string;
  keterangan: string;
};

const INITIAL: Values = {
  judul: "",
  kategoriId: "",
  tanggalArsip: "",
  nomorArsip: "",
  nomorSurat: "",
  linkBerkas: "",
  keterangan: "",
};

const DAFTAR_PATH = "/arsip/daftar";

/* ---------- Style bersama ---------- */

const inputClass =
  "h-11 w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] px-4 text-sm text-[var(--color-text-ink)] shadow-[0_1px_2px_rgba(0,0,0,0.05)] outline-none placeholder:text-[var(--color-text-muted)] focus-visible:border-[var(--color-primary-strong)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary-strong)]/40";

const readonlyClass = "flex h-11 w-full items-center rounded-lg border border-[var(--color-border-default)] bg-[var(--color-tint-primary)] pl-4 pr-10 text-sm text-[var(--color-text-ink)] shadow-[0_1px_2px_rgba(0,0,0,0.05)]";

/* ---------- Helper ---------- */

function isValidHttpUrl(value: string) {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/* ---------- Sub-komponen ---------- */

function Field({ label, required, htmlFor, hint, hintStyle = "note", children, className }: { label: string; required?: boolean; htmlFor: string; hint?: string; hintStyle?: "info" | "note"; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="flex items-center gap-1 text-sm font-semibold leading-5 text-[var(--color-text-ink)]">
        {label}
        {required && (
          <span aria-hidden className="font-bold text-[var(--color-danger-solid)]">
            *
          </span>
        )}
      </label>
      {children}
      {hint &&
        (hintStyle === "info" ? (
          <p className="flex items-center gap-1 text-[13px] leading-4.5 text-[var(--color-text-secondary)]">
            <Info className="size-3.25 shrink-0" aria-hidden />
            {hint}
          </p>
        ) : (
          <p className="text-[11px] font-bold leading-3.5 tracking-[0.44px] text-[var(--color-text-secondary)]">{hint}</p>
        ))}
    </div>
  );
}

function SectionCard({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] shadow-[0_1px_1px_rgba(0,0,0,0.05)]">
      <div className="flex items-center gap-2 border-b border-[var(--color-border-default)] bg-[var(--color-tint-primary)] px-8 py-4 text-[var(--color-primary-strong)]">
        {icon}
        <h2 className="text-xl font-semibold leading-7 tracking-[-0.2px] text-[var(--color-text-ink)]">{title}</h2>
      </div>
      <div className="flex flex-col gap-6 p-8">{children}</div>
    </section>
  );
}

function RetensiField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-xs font-semibold leading-4 tracking-[0.24px] text-[var(--color-text-secondary)]">{label}</span>
      <div className="relative">
        <div className={readonlyClass} aria-readonly>
          <span className="truncate">{value}</span>
        </div>
        <Lock className="pointer-events-none absolute right-3 top-3.5 size-3 text-[var(--color-text-secondary)]" aria-hidden />
      </div>
    </div>
  );
}

/* ---------- Form ---------- */

function FormulirArsipFormInner({ kategori, mode = "create", arsipId, initialValues }: { kategori: KategoriOption[]; mode?: "create" | "edit"; arsipId?: string; initialValues?: Values }) {
  const isEdit = mode === "edit";
  const router = useRouter();
  const [v, setV] = useState<Values>(initialValues ?? INITIAL);
  const [submitting, setSubmitting] = useState(false);
  const [confirmEditOpen, setConfirmEditOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    title: string;
    message: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const errorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: "center" });
  }, [error]);

  const set = (key: keyof Values) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setV((prev) => ({ ...prev, [key]: e.target.value }));

  const selected = kategori.find((k) => String(k.id) === v.kategoriId);
  const tahun = v.tanggalArsip ? Number(v.tanggalArsip.slice(0, 4)) : null;

  const retensiAktifText = !selected ? "Pilih kategori terlebih dahulu" : tahun ? `${selected.retensiAktif} Tahun (Aktif hingga ${tahun + selected.retensiAktif})` : `${selected.retensiAktif} Tahun`;

  const retensiInaktifText = !selected ? "Pilih kategori terlebih dahulu" : tahun ? `${selected.retensiInaktif} Tahun (Inaktif hingga ${tahun + selected.retensiAktif + selected.retensiInaktif})` : `${selected.retensiInaktif} Tahun`;

  const linkTrim = v.linkBerkas.trim();
  const linkValid = linkTrim !== "" && isValidHttpUrl(linkTrim);

  function validateBeforeSend(): boolean {
    setError(null);

    if (!linkTrim) {
      const msg = "Link berkas arsip wajib diisi.";
      setError(msg);

      return false;
    }
    if (!linkValid) {
      const msg = "Link berkas tidak valid. Gunakan alamat yang diawali http:// atau https://";
      setError(msg);

      return false;
    }
    if (isEdit && !arsipId) {
      const msg = "ID arsip tidak ditemukan.";
      setError(msg);

      return false;
    }
    return true;
  }

  async function kirimArsip() {
    if (submitting) return;
    setSubmitting(true);
    setConfirmEditOpen(false);

    try {
      const nomorSuratTrim = v.nomorSurat.trim();
      const nomorArsipTrim = v.nomorArsip.trim() || nomorSuratTrim;
      const payload = {
        nomor_arsip: nomorArsipTrim,
        nomor_surat: nomorSuratTrim,
        judul: v.judul.trim(),
        kategori_id: Number(v.kategoriId),
        tanggal_arsip: v.tanggalArsip,
        link_berkas: linkTrim,
        keterangan: v.keterangan.trim() || null,
      };

      const res = await fetch(isEdit ? `/api/arsip/${arsipId}` : "/api/arsip", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => null)) as {
        message?: string;
      } | null;

      if (!res.ok) {
        const msg = data?.message ?? "Gagal menyimpan arsip.";
        setError(msg);

        setSubmitting(false);
        return;
      }

      setSubmitting(false);
      setFeedback({
        variant: "success",
        title: isEdit ? "Perubahan arsip disimpan" : "Arsip berhasil disimpan",
        message: data?.message ?? (isEdit ? "Data arsip berhasil diperbarui dan status validasi dikembalikan ke Menunggu Validasi." : "Berkas arsip baru berhasil ditambahkan ke direktori."),
      });
    } catch {
      const msg = "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.";
      setError(msg);

      setSubmitting(false);
    }
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    if (!validateBeforeSend()) return;

    if (isEdit) {
      setConfirmEditOpen(true);
      return;
    }

    void kirimArsip();
  }

  function handleFeedbackClose() {
    const wasSuccess = feedback?.variant === "success";
    setFeedback(null);
    if (wasSuccess) {
      router.push(DAFTAR_PATH);
      router.refresh();
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-1 flex-col justify-between bg-[var(--color-bg-page)]">
      <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        <div className="flex items-center rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-6 py-4 shadow-[0_1px_1px_rgba(0,0,0,0.05)]">
          <h1 className="text-2xl font-bold leading-8 tracking-[-0.5px] text-[var(--color-text-ink)] sm:text-[28px] sm:leading-9">{isEdit ? "Ubah Berkas Arsip" : "Formulir Berkas Arsip"}</h1>
        </div>
        {error && (
          <div ref={errorRef} role="alert" className="flex items-start gap-2 rounded-xl bg-[var(--color-danger-bg)] px-5 py-3 text-sm font-semibold text-[var(--color-danger-solid)]">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            {error}
          </div>
        )}

        {/* Card 1: Informasi utama */}
        <SectionCard icon={<FileText className="size-4.5" aria-hidden />} title="Informasi Utama Arsip">
          <Field label="Judul Arsip" required htmlFor="judul" hint="Gunakan nama dokumen lengkap dan jelas sesuai naskah dinas resmi UPI." hintStyle="info">
            <input id="judul" name="judul" type="text" required value={v.judul} onChange={set("judul")} placeholder="Contoh: Surat Keputusan Dekan tentang Penetapan Beban Tugas Mengajar" className={inputClass} />
          </Field>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Field label="Kategori Arsip" required htmlFor="kategoriId" hint="Klasifikasi menentukan masa jadwal retensi arsip (JRA).">
              <div className="relative">
                <select id="kategoriId" name="kategoriId" required value={v.kategoriId} onChange={set("kategoriId")} className={cn(inputClass, "appearance-none pr-10")}>
                  <option value="" disabled>
                    Pilih kategori arsip
                  </option>
                  {kategori.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.nama} ({k.kode})
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-2.5 -translate-y-1/2 text-[var(--color-text-secondary)]" aria-hidden />
              </div>
            </Field>

            <Field label="Tanggal Arsip" required htmlFor="tanggalArsip" hint="Tanggal penerbitan dokumen asli.">
              <input id="tanggalArsip" name="tanggalArsip" type="date" required value={v.tanggalArsip} onChange={set("tanggalArsip")} className={inputClass} />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Field label="No. Berkas / Naskah Dinas" required htmlFor="nomorSurat" hint="Nomor surat resmi dokumen, tidak boleh sama dengan arsip lain.">
              <input id="nomorSurat" name="nomorSurat" type="text" required value={v.nomorSurat} onChange={set("nomorSurat")} placeholder="Contoh: 042/UN40.FPMIPA/LL/2024" className={inputClass} />
            </Field>

            <Field label="No. Arsip (opsional)" htmlFor="nomorArsip" hint="Opsional. Jika dikosongkan, otomatis mengikuti nomor berkas/surat.">
              <input id="nomorArsip" name="nomorArsip" type="text" value={v.nomorArsip} onChange={set("nomorArsip")} placeholder="Contoh: ARS-2026-001 (opsional)" className={inputClass} />
            </Field>
          </div>

          <Field label="Keterangan (opsional)" htmlFor="keterangan">
            <textarea id="keterangan" name="keterangan" rows={3} value={v.keterangan} onChange={set("keterangan")} placeholder="Catatan tambahan tentang arsip ini" className={cn(inputClass, "h-auto resize-y py-3")} />
          </Field>

          {/* Retensi otomatis */}
          <div className="flex flex-col gap-4 rounded-xl bg-[var(--color-tint-primary)] p-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <RetensiField label="Retensi Aktif" value={retensiAktifText} />
              <RetensiField label="Retensi Inaktif" value={retensiInaktifText} />
            </div>
            <p className="flex items-center gap-1 text-[13px] leading-4.5 text-[var(--color-text-secondary)]">
              <Sparkles className="size-3.5 shrink-0" aria-hidden />
              Informasi retensi aktif dan inaktif otomatis disesuaikan secara dinamis berdasarkan kategori klasifikasi yang dipilih.
            </p>
          </div>
        </SectionCard>

        {/* Card 2: Link berkas digital */}
        <SectionCard icon={<Link2 className="size-4.5" aria-hidden />} title="Link Berkas Digital Arsip">
          <Field label="Link Berkas" required htmlFor="linkBerkas" hint="Tempel link dokumen (mis. Google Drive). Pastikan akses link sudah dibuka untuk pihak yang berwenang." hintStyle="info">
            <div className="flex flex-col gap-3 sm:flex-row">
              <input id="linkBerkas" name="linkBerkas" type="url" required inputMode="url" value={v.linkBerkas} onChange={set("linkBerkas")} placeholder="https://drive.google.com/file/d/..." className={inputClass} />
              {linkValid && (
                <a
                  href={linkTrim}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[var(--color-tint-primary)] px-4 text-[13px] font-semibold text-[var(--color-text-ink)] hover:bg-[var(--color-tint-secondary)]"
                >
                  <ExternalLink className="size-4" aria-hidden />
                  Buka Link
                </a>
              )}
            </div>
          </Field>
        </SectionCard>
      </div>

      {/* Action bar */}
      <div className="sticky bottom-0 z-20 mt-auto flex min-h-20 flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border-default)] bg-[var(--color-bg-surface)]/95 px-4 py-3 shadow-[0_-4px_16px_rgba(11,42,76,0.06)] backdrop-blur-[6px] sm:px-8">
        <Link
          href={DAFTAR_PATH}
          className="inline-flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold leading-5 text-[var(--color-text-secondary)] hover:bg-[var(--color-tint-primary)] hover:text-[var(--color-text-ink)]"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Batal / Kembali ke Direktori
        </Link>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--color-primary-strong)] px-5 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm hover:bg-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Simpan Arsip"}
          <Send className="size-3.5" aria-hidden="true" />
        </button>
      </div>

      <ConfirmActionDialog
        open={confirmEditOpen}
        loading={submitting}
        title="Simpan perubahan arsip?"
        description="Perubahan pada arsip ini akan disimpan dan status validasi dikembalikan ke Menunggu Validasi."
        onCancel={() => setConfirmEditOpen(false)}
        onConfirm={() => void kirimArsip()}
      />

      <ResultFeedbackDialog open={feedback !== null} variant={feedback?.variant ?? "success"} title={feedback?.title ?? ""} message={feedback?.message ?? ""} onClose={handleFeedbackClose} />
    </form>
  );
}

export default withFreshOnRevisit(FormulirArsipFormInner);
