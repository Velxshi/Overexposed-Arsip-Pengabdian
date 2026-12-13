"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  CircleAlert,
  ExternalLink,
  Info,
  Mail,
  Pencil,
  Shield,
  UserCheck,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ResultFeedbackDialog } from "@/components/ui/action-dialog";
import { SINTA_AUTHOR_PROFILE_URL } from "@/components/Tridharma/TridharmaPageComponents";
import { cn } from "@/lib/utils";

export interface ProfilData {
  sub: string;
  nama: string;
  email: string;
  nip: string | null;
  role: string;
  sinta_id: string | null;
}

interface ProfilClientProps {
  profil: ProfilData;
  canEditSintaId: boolean;
}

const SINTA_ID_PATTERN = /^\d{1,20}$/;

function formatRoleLabel(role: string): string {
  switch (role) {
    case "Staff_Kaprodi":
      return "Staff Kaprodi";
    default:
      return role;
  }
}

export default function ProfilClient({
  profil,
  canEditSintaId,
}: ProfilClientProps) {
  const router = useRouter();
  const [sintaIdTersimpan, setSintaIdTersimpan] = React.useState<string | null>(
    profil.sinta_id,
  );
  const [inputSintaId, setInputSintaId] = React.useState<string>(
    profil.sinta_id ?? "",
  );
  const [sedangEdit, setSedangEdit] = React.useState<boolean>(
    profil.sinta_id === null,
  );
  const [menyimpan, setMenyimpan] = React.useState<boolean>(false);
  const [galat, setGalat] = React.useState<string | null>(null);
  const [pesanSukses, setPesanSukses] = React.useState<string | null>(null);
  const [konfirmasiBuka, setKonfirmasiBuka] = React.useState<boolean>(false);
  const [feedback, setFeedback] = React.useState<{
    variant: "success" | "error";
    title: string;
    message: string;
  } | null>(null);

  const dialogRef = React.useRef<HTMLDialogElement>(null);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (konfirmasiBuka) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [konfirmasiBuka]);

  const initials =
    profil.nama
      .split(" ")
      .map((word) => word[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "U";

  const trimmedInput = inputSintaId.trim();
  const formatValid = SINTA_ID_PATTERN.test(trimmedInput);
  const sedangMengganti =
    sintaIdTersimpan !== null &&
    trimmedInput !== "" &&
    trimmedInput !== sintaIdTersimpan;

  async function kirimSimpan(nilaiSinta: string) {
    setMenyimpan(true);
    setGalat(null);
    setPesanSukses(null);
    setKonfirmasiBuka(false);

    try {
      const res = await fetch("/api/profil", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ sinta_id: nilaiSinta }),
      });

      const body = (await res.json().catch(() => null)) as {
        message?: string;
        data?: { dosen_id: number; sinta_id: string; diganti: boolean };
      } | null;

      if (!res.ok) {
        const pesan = body?.message ?? "Gagal menyimpan SINTA ID.";
        setGalat(pesan);
        return;
      }

      const hasilSinta = body?.data?.sinta_id ?? nilaiSinta;
      const pesan = body?.message ?? "SINTA ID berhasil disimpan.";

      setSintaIdTersimpan(hasilSinta);
      setInputSintaId(hasilSinta);
      setSedangEdit(false);
      setPesanSukses(pesan);
      setFeedback({
        variant: "success",
        title: "SINTA ID berhasil disimpan",
        message: pesan,
      });

      window.dispatchEvent(new Event("app:session-updated"));
      router.refresh();
    } catch {
      const pesan =
        "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.";
      setGalat(pesan);
    } finally {
      setMenyimpan(false);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGalat(null);
    setPesanSukses(null);

    if (!formatValid) {
      setGalat("SINTA ID harus berupa angka, 1 sampai 20 digit.");
      return;
    }

    if (sintaIdTersimpan !== null && trimmedInput !== sintaIdTersimpan) {
      setKonfirmasiBuka(true);
      return;
    }

    void kirimSimpan(trimmedInput);
  }

  function mulaiEdit() {
    setInputSintaId(sintaIdTersimpan ?? "");
    setGalat(null);
    setPesanSukses(null);
    setSedangEdit(true);
  }

  function batalEdit() {
    setInputSintaId(sintaIdTersimpan ?? "");
    setGalat(null);
    setSedangEdit(false);
  }

  const sintaProfileHref = sintaIdTersimpan
    ? `${SINTA_AUTHOR_PROFILE_URL}${encodeURIComponent(sintaIdTersimpan)}`
    : null;

  return (
    <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-6 px-4 py-6 sm:px-6">
      {/* Header Profil */}
      <section className="overflow-hidden rounded-2xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] shadow-[0_1px_3px_rgba(11,42,76,0.06)]">
        <div className="bg-[var(--color-primary)] px-6 py-5 text-white sm:px-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.6px] text-[var(--color-secondary)]">
            Akun Pengguna
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-lexend)] text-2xl font-bold leading-8 sm:text-[28px] sm:leading-9">
            Profil Saya
          </h1>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5 sm:px-8">
          <div className="flex items-center gap-4">
            <Avatar className="size-16 shrink-0 shadow-[0_0_0_3px_var(--color-secondary)]">
              <AvatarImage src="/profile.png" alt={profil.nama} />
              <AvatarFallback className="bg-[var(--color-tint-secondary)] font-[family-name:var(--font-lexend)] text-lg font-bold text-[var(--color-primary-strong)]">
                {initials}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0">
              <h2 className="truncate font-[family-name:var(--font-lexend)] text-lg font-bold text-[var(--color-text-ink)] sm:text-xl">
                {profil.nama}
              </h2>
              <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-[var(--color-text-secondary)]">
                <Mail className="size-3.5 shrink-0" aria-hidden />
                <span className="truncate">{profil.email}</span>
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-tint-secondary)] px-3 py-0.5 text-xs font-bold text-[var(--color-primary-strong)]">
                  <Shield className="size-3.5" aria-hidden />
                  {formatRoleLabel(profil.role)}
                </span>

                {canEditSintaId && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold",
                      sintaIdTersimpan
                        ? "bg-[var(--color-success-bg)] text-[var(--color-success-text)]"
                        : "bg-[var(--color-warning-bg)] text-[var(--color-warning-text)]",
                    )}
                  >
                    {sintaIdTersimpan ? (
                      <>
                        <BadgeCheck className="size-3.5" aria-hidden />
                        Terhubung ke SINTA
                      </>
                    ) : (
                      <>
                        <CircleAlert className="size-3.5" aria-hidden />
                        SINTA ID belum diisi
                      </>
                    )}
                  </span>
                )}
              </div>
            </div>
          </div>

          {canEditSintaId && sintaIdTersimpan && (
            <Link
              href="/tridharma"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--color-tint-primary)] px-4 text-sm font-semibold text-[var(--color-primary-strong)] transition-colors hover:bg-[var(--color-tint-secondary)]"
            >
              Dashboard Tridharma
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          )}
        </div>
      </section>

      {/* Konten Utama */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Kartu Informasi Akun */}
        <section
          className={cn(
            "flex flex-col justify-between rounded-2xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[0_1px_3px_rgba(11,42,76,0.06)]",
            canEditSintaId ? "lg:col-span-6" : "lg:col-span-12",
          )}
        >
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-[var(--color-tint-primary)] text-[var(--color-primary-strong)]">
                <UserCheck className="size-4.5" aria-hidden />
              </span>
              <div>
                <h2 className="font-[family-name:var(--font-lexend)] text-base font-bold text-[var(--color-text-ink)]">
                  Informasi Akun
                </h2>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  Identitas akun yang aktif pada sesi SSO SACIBIRU
                </p>
              </div>
            </div>

            <dl className="mt-5 divide-y divide-[var(--color-tint-primary)]">
              <div className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-3 sm:gap-4">
                <dt className="text-xs font-bold uppercase tracking-[0.4px] text-[var(--color-text-muted)]">
                  Nama Lengkap
                </dt>
                <dd className="text-sm font-semibold text-[var(--color-text-ink)] sm:col-span-2">
                  {profil.nama}
                </dd>
              </div>

              <div className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-3 sm:gap-4">
                <dt className="text-xs font-bold uppercase tracking-[0.4px] text-[var(--color-text-muted)]">
                  Email
                </dt>
                <dd className="break-all text-sm font-medium text-[var(--color-text-ink)] sm:col-span-2">
                  {profil.email}
                </dd>
              </div>

              <div className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-3 sm:gap-4">
                <dt className="text-xs font-bold uppercase tracking-[0.4px] text-[var(--color-text-muted)]">
                  NIP / Identitas
                </dt>
                <dd className="font-mono text-sm font-semibold text-[var(--color-text-ink)] sm:col-span-2">
                  {profil.nip || "-"}
                </dd>
              </div>

              <div className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-3 sm:gap-4">
                <dt className="text-xs font-bold uppercase tracking-[0.4px] text-[var(--color-text-muted)]">
                  Peran
                </dt>
                <dd className="text-sm font-semibold text-[var(--color-text-ink)] sm:col-span-2">
                  {formatRoleLabel(profil.role)}
                </dd>
              </div>

              {!canEditSintaId && sintaIdTersimpan && (
                <div className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-3 sm:gap-4">
                  <dt className="text-xs font-bold uppercase tracking-[0.4px] text-[var(--color-text-muted)]">
                    SINTA ID
                  </dt>
                  <dd className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[var(--color-text-ink)] sm:col-span-2">
                    <span className="font-mono">{sintaIdTersimpan}</span>
                    {sintaProfileHref && (
                      <a
                        href={sintaProfileHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary-strong)] hover:underline"
                      >
                        Lihat di SINTA
                        <ExternalLink className="size-3.5" aria-hidden />
                      </a>
                    )}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-[var(--color-bg-page)] px-4 py-3 text-xs leading-5 text-[var(--color-text-secondary)]">
            <Info
              className="mt-0.5 size-4 shrink-0 text-[var(--color-primary-strong)]"
              aria-hidden
            />
            <p>
              {canEditSintaId
                ? "Nama, email, NIP, dan peran berasal dari SSO SACIBIRU. Perubahan identitas utama dilakukan melalui portal SSO."
                : "Informasi profil akun diambil dari SSO SACIBIRU dan bersifat baca saja untuk peran Anda."}
            </p>
          </div>
        </section>

        {/* Kartu Pengaturan SINTA ID (khusus Dosen & Kaprodi) */}
        {canEditSintaId && (
          <section className="flex flex-col rounded-2xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[0_1px_3px_rgba(11,42,76,0.06)] lg:col-span-6">
            <div>
              <h2 className="font-[family-name:var(--font-lexend)] text-base font-bold text-[var(--color-text-ink)]">
                Pengaturan SINTA ID
              </h2>
              <p className="mt-1 text-xs leading-5 text-[var(--color-text-secondary)]">
                Hubungkan akun dosen Anda dengan SINTA ID agar data publikasi,
                penelitian, pengabdian, HKI, dan buku dapat dikelola dan
                disinkronkan.
              </p>
            </div>

            {pesanSukses && (
              <div
                role="status"
                className="mt-4 flex flex-col gap-3 rounded-xl bg-[var(--color-success-bg)] p-4 text-sm text-[var(--color-success-text)]"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 size-4.5 shrink-0"
                    aria-hidden
                  />
                  <p className="font-medium leading-5">{pesanSukses}</p>
                </div>
                <div>
                  <Link
                    href="/tridharma"
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[var(--color-success-text)] px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                  >
                    Tarik Data SINTA di Dashboard Tridharma
                    <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                </div>
              </div>
            )}

            {galat && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-xl bg-[var(--color-danger-bg)] p-4 text-sm text-[var(--color-danger-solid)]"
              >
                <CircleAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
                <p className="font-medium leading-5">{galat}</p>
              </div>
            )}

            {sintaIdTersimpan !== null && !sedangEdit ? (
              <div className="mt-5 flex flex-1 flex-col justify-between gap-5">
                <div className="rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-page)] p-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.44px] text-[var(--color-text-muted)]">
                    SINTA ID Terdaftar
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-[var(--color-text-ink)]">
                    {sintaIdTersimpan}
                  </p>
                  {sintaProfileHref && (
                    <a
                      href={sintaProfileHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary-strong)] hover:underline"
                    >
                      Buka profil penulis di SINTA
                      <ExternalLink className="size-3.5" aria-hidden />
                    </a>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={mulaiEdit}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--color-primary-strong)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-primary)]"
                  >
                    <Pencil className="size-4" aria-hidden />
                    Ubah SINTA ID
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="mt-5 flex flex-1 flex-col justify-between gap-5"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="sinta-id-input"
                      className="text-xs font-bold uppercase tracking-[0.4px] text-[var(--color-text-ink)]"
                    >
                      SINTA ID
                    </label>
                    <input
                      id="sinta-id-input"
                      name="sinta_id"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={20}
                      required
                      disabled={menyimpan}
                      value={inputSintaId}
                      onChange={(e) => {
                        setInputSintaId(e.target.value);
                        if (galat) setGalat(null);
                      }}
                      placeholder="Contoh: 6681751"
                      aria-describedby="sinta-id-hint"
                      className="h-11 w-full rounded-xl border border-[var(--color-border-strong)] bg-white px-3.5 font-mono text-sm font-semibold text-[var(--color-text-ink)] placeholder:font-sans placeholder:font-normal placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 disabled:opacity-60"
                    />
                    <p
                      id="sinta-id-hint"
                      className="text-xs leading-5 text-[var(--color-text-muted)]"
                    >
                      Masukkan 1 sampai 20 digit angka dari tautan profil SINTA
                      Anda, misalnya{" "}
                      <span className="font-mono text-[var(--color-text-secondary)]">
                        .../authors/profile/6681751
                      </span>
                      .
                    </p>
                  </div>

                  {trimmedInput !== "" && !formatValid && (
                    <p className="text-xs font-medium text-[var(--color-danger-solid)]">
                      Hanya angka yang diperbolehkan (1 sampai 20 digit).
                    </p>
                  )}

                  {sedangMengganti && (
                    <div className="flex items-start gap-2.5 rounded-xl bg-[var(--color-warning-bg)] p-3.5 text-xs leading-5 text-[var(--color-warning-text)]">
                      <AlertTriangle
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden
                      />
                      <p>
                        Mengganti SINTA ID akan menghapus data hasil sinkronisasi
                        SINTA lama (profil SINTA, skor, metrik, serta data
                        publikasi, kegiatan, HKI, dan buku dari SINTA). Data yang
                        Anda tambahkan secara manual tetap dipertahankan.
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={
                      menyimpan ||
                      trimmedInput === "" ||
                      !formatValid ||
                      (sintaIdTersimpan !== null &&
                        trimmedInput === sintaIdTersimpan)
                    }
                    className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--color-primary-strong)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {menyimpan
                      ? "Menyimpan..."
                      : sintaIdTersimpan === null
                        ? "Simpan SINTA ID"
                        : "Simpan Perubahan"}
                  </button>

                  {sintaIdTersimpan !== null && (
                    <button
                      type="button"
                      onClick={batalEdit}
                      disabled={menyimpan}
                      className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--color-border-strong)] bg-white px-4 text-sm font-semibold text-[var(--color-text-ink)] transition-colors hover:bg-[var(--color-tint-neutral)] disabled:opacity-50"
                    >
                      Batal
                    </button>
                  )}
                </div>
              </form>
            )}
          </section>
        )}
      </div>

      {/* Dialog Konfirmasi Ganti SINTA ID */}
      {canEditSintaId && (
        <dialog
          ref={dialogRef}
          onClose={() => setKonfirmasiBuka(false)}
          aria-labelledby="dialog-ganti-sinta-title"
          className="m-auto w-[min(460px,calc(100%-2rem))] rounded-2xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 text-[var(--color-text-ink)] shadow-[0_20px_50px_rgba(11,42,76,0.2)] backdrop:bg-black/45 backdrop:backdrop-blur-[2px]"
        >
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-warning-bg)] text-[var(--color-warning-text)]">
              <AlertTriangle className="size-5" aria-hidden />
            </span>
            <div>
              <h3
                id="dialog-ganti-sinta-title"
                className="font-[family-name:var(--font-lexend)] text-lg font-bold text-[var(--color-text-ink)]"
              >
                Ganti SINTA ID?
              </h3>
              <p className="mt-1 text-sm leading-6 text-[var(--color-text-secondary)]">
                Anda akan mengganti SINTA ID dari{" "}
                <strong className="font-mono text-[var(--color-text-ink)]">
                  {sintaIdTersimpan}
                </strong>{" "}
                menjadi{" "}
                <strong className="font-mono text-[var(--color-text-ink)]">
                  {trimmedInput}
                </strong>
                .
              </p>
              <p className="mt-2 text-xs leading-5 text-[var(--color-text-secondary)]">
                Data hasil crawl SINTA lama akan dikosongkan dan dilepas dari
                akun Anda, sedangkan data manual tetap tersimpan. Setelah
                disimpan, tarik data SINTA ulang untuk mengisi data baru.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setKonfirmasiBuka(false)}
              disabled={menyimpan}
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--color-border-strong)] bg-white px-4 text-sm font-semibold text-[var(--color-text-ink)] transition-colors hover:bg-[var(--color-tint-neutral)]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => void kirimSimpan(trimmedInput)}
              disabled={menyimpan}
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--color-primary-strong)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-primary)] disabled:opacity-60"
            >
              {menyimpan ? "Menyimpan..." : "Ya, Ganti SINTA ID"}
            </button>
          </div>
        </dialog>
      )}

      <ResultFeedbackDialog
        open={feedback !== null}
        variant={feedback?.variant ?? "success"}
        title={feedback?.title ?? ""}
        message={feedback?.message ?? ""}
        onClose={() => setFeedback(null)}
      />
    </div>
  );
}
