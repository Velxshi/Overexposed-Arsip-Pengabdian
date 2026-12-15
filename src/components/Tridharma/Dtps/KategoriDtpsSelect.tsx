"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import { toast } from "sonner";

import type {
  JenisPublikasiDtps,
  LuaranPublikasiDtps,
  SumberPembiayaanDtps,
} from "@/generated/prisma/client";
import {
  DAFTAR_JENIS_PUBLIKASI_DTPS,
  DAFTAR_LUARAN_PUBLIKASI_DTPS,
  DAFTAR_SUMBER_PEMBIAYAAN_DTPS,
} from "@/lib/dtps";
import { cn } from "@/lib/utils";

async function bacaPesanJson(res: Response, cadangan: string): Promise<string> {
  try {
    const body = (await res.json()) as { message?: string };
    return typeof body.message === "string" && body.message
      ? body.message
      : cadangan;
  } catch {
    return cadangan;
  }
}

export function KategoriKegiatanDtpsControl({
  id,
  nilaiAwal,
}: {
  id: number;
  nilaiAwal: SumberPembiayaanDtps | null;
}) {
  const router = useRouter();
  const base = nilaiAwal ?? "";
  const [override, setOverride] = React.useState<{
    base: string;
    nilai: string;
  } | null>(null);
  const nilai = override && override.base === base ? override.nilai : base;

  const [statusSimpan, setStatusSimpan] = React.useState<
    "diam" | "menyimpan" | "tersimpan" | "galat"
  >("diam");
  const [pesanGalat, setPesanGalat] = React.useState<string | null>(null);

  const selectId = `dtps-kegiatan-select-${id}`;

  async function ubah(nilaiBaru: string) {
    setOverride({ base, nilai: nilaiBaru });
    setStatusSimpan("menyimpan");
    setPesanGalat(null);

    try {
      const res = await fetch(`/api/tridarma/dtps/kegiatan/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sumber_pembiayaan_dtps: nilaiBaru || null,
        }),
      });

      if (!res.ok) {
        const pesan = await bacaPesanJson(
          res,
          "Gagal menyimpan kategori DTPS kegiatan.",
        );
        setOverride(null);
        setStatusSimpan("galat");
        setPesanGalat(pesan);
        toast.error(pesan);
        return;
      }

      setStatusSimpan("tersimpan");
      toast.success("Kategori pembiayaan DTPS diperbarui.");
      React.startTransition(() => {
        router.refresh();
      });
    } catch {
      setOverride(null);
      setStatusSimpan("galat");
      const pesan = "Koneksi terputus saat menyimpan kategori DTPS.";
      setPesanGalat(pesan);
      toast.error(pesan);
    }
  }

  return (
    <div className="min-w-[230px]">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={selectId}
          className="block text-[11px] font-bold text-[var(--color-text-secondary)]"
        >
          Sumber pembiayaan
        </label>
        <span
          aria-live="polite"
          className="inline-flex items-center gap-1 text-[11px] font-semibold"
        >
          {statusSimpan === "menyimpan" && (
            <span className="inline-flex items-center gap-1 text-[var(--color-primary-strong)]">
              <Loader2 className="size-3 animate-spin" aria-hidden="true" />
              Menyimpan...
            </span>
          )}
          {statusSimpan === "tersimpan" && (
            <span className="inline-flex items-center gap-1 text-[var(--color-success-text)]">
              <Check className="size-3" aria-hidden="true" />
              Tersimpan
            </span>
          )}
        </span>
      </div>

      <div className="relative mt-1">
        <select
          id={selectId}
          value={nilai}
          disabled={statusSimpan === "menyimpan"}
          onChange={(e) => void ubah(e.target.value)}
          className={cn(
            "min-h-11 w-full appearance-none rounded-lg border bg-[var(--color-bg-surface)] py-2 pl-3 pr-9 text-xs font-semibold leading-4 text-[var(--color-text-ink)] transition-colors disabled:opacity-60",
            nilai
              ? "border-[var(--color-border-strong)]"
              : "border-[var(--color-warning-text)] bg-[var(--color-tint-accent)]/45",
          )}
        >
          <option value="">Belum dikategorikan</option>
          {DAFTAR_SUMBER_PEMBIAYAAN_DTPS.map((opsi) => (
            <option key={opsi.kode} value={opsi.kode}>
              {opsi.no}. {opsi.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[var(--color-text-secondary)]"
          aria-hidden="true"
        />
      </div>

      {pesanGalat && (
        <p role="alert" className="mt-1 text-xs font-medium text-[var(--color-danger-solid)]">
          {pesanGalat}
        </p>
      )}
    </div>
  );
}

export function KategoriPublikasiDtpsControl({
  id,
  luaranAwal,
  jenisAwal,
  defaultLuaran,
}: {
  id: number;
  luaranAwal: LuaranPublikasiDtps | null;
  jenisAwal: JenisPublikasiDtps | null;
  defaultLuaran: LuaranPublikasiDtps;
}) {
  const router = useRouter();
  const baseKey = `${luaranAwal ?? ""}|${jenisAwal ?? ""}`;
  const [override, setOverride] = React.useState<{
    baseKey: string;
    luaran: string;
    jenis: string;
  } | null>(null);
  const aktifOverride = override && override.baseKey === baseKey ? override : null;
  const luaran = aktifOverride ? aktifOverride.luaran : (luaranAwal ?? "");
  const jenis = aktifOverride ? aktifOverride.jenis : (jenisAwal ?? "");

  const [statusSimpan, setStatusSimpan] = React.useState<
    "diam" | "menyimpan" | "tersimpan" | "butuh_jenis" | "galat"
  >("diam");
  const [pesanGalat, setPesanGalat] = React.useState<string | null>(null);

  const luaranId = `dtps-pub-luaran-${id}`;
  const jenisId = `dtps-pub-jenis-${id}`;
  const sudahTersimpan = Boolean(luaranAwal && jenisAwal);

  async function simpanPasangan(
    nextLuaran: string | null,
    nextJenis: string | null,
    prevLuaran: string,
    prevJenis: string,
  ) {
    setStatusSimpan("menyimpan");
    setPesanGalat(null);

    try {
      const res = await fetch(`/api/tridarma/dtps/publikasi/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          luaran_dtps: nextLuaran,
          jenis_publikasi_dtps: nextJenis,
        }),
      });

      if (!res.ok) {
        const pesan = await bacaPesanJson(
          res,
          "Gagal menyimpan kategori DTPS publikasi.",
        );
        setOverride({ baseKey, luaran: prevLuaran, jenis: prevJenis });
        setStatusSimpan("galat");
        setPesanGalat(pesan);
        toast.error(pesan);
        return;
      }

      setStatusSimpan("tersimpan");
      toast.success("Kategori publikasi DTPS diperbarui.");
      React.startTransition(() => {
        router.refresh();
      });
    } catch {
      setOverride({ baseKey, luaran: prevLuaran, jenis: prevJenis });
      setStatusSimpan("galat");
      const pesan = "Koneksi terputus saat menyimpan kategori DTPS.";
      setPesanGalat(pesan);
      toast.error(pesan);
    }
  }

  function saatLuaranBerubah(nextLuaran: string) {
    const prevLuaran = luaran;
    const prevJenis = jenis;

    if (!nextLuaran) {
      setOverride({ baseKey, luaran: "", jenis: "" });
      if (sudahTersimpan) {
        void simpanPasangan(null, null, prevLuaran, prevJenis);
      } else {
        setStatusSimpan("diam");
      }
      return;
    }

    setOverride({ baseKey, luaran: nextLuaran, jenis });
    if (jenis) {
      void simpanPasangan(nextLuaran, jenis, prevLuaran, prevJenis);
    } else {
      setStatusSimpan("butuh_jenis");
      setPesanGalat(null);
    }
  }

  function saatJenisBerubah(nextJenis: string) {
    const prevLuaran = luaran;
    const prevJenis = jenis;

    if (!nextJenis) {
      setOverride({ baseKey, luaran: "", jenis: "" });
      if (sudahTersimpan) {
        void simpanPasangan(null, null, prevLuaran, prevJenis);
      } else {
        setStatusSimpan("diam");
      }
      return;
    }

    const efektifLuaran = luaran || defaultLuaran;
    setOverride({ baseKey, luaran: efektifLuaran, jenis: nextJenis });
    void simpanPasangan(efektifLuaran, nextJenis, prevLuaran, prevJenis);
  }

  const lengkap = Boolean(luaran && jenis);

  return (
    <div className="flex min-w-[260px] flex-col gap-2">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[128px_minmax(180px,1fr)]">
        <div>
          <label
            htmlFor={luaranId}
            className="block text-[11px] font-bold text-[var(--color-text-secondary)]"
          >
            Luaran kegiatan
          </label>
          <div className="relative mt-1">
            <select
              id={luaranId}
              value={luaran}
              disabled={statusSimpan === "menyimpan"}
              onChange={(e) => saatLuaranBerubah(e.target.value)}
              className={cn(
                "min-h-11 w-full appearance-none rounded-lg border bg-[var(--color-bg-surface)] py-2 pl-2.5 pr-8 text-xs font-semibold leading-4 text-[var(--color-text-ink)] disabled:opacity-60",
                lengkap
                  ? "border-[var(--color-border-strong)]"
                  : "border-[var(--color-warning-text)] bg-[var(--color-tint-accent)]/45",
              )}
            >
              <option value="">Belum dipilih</option>
              {DAFTAR_LUARAN_PUBLIKASI_DTPS.map((opsi) => (
                <option key={opsi.kode} value={opsi.kode}>
                  {opsi.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[var(--color-text-secondary)]"
              aria-hidden="true"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={jenisId}
              className="block text-[11px] font-bold text-[var(--color-text-secondary)]"
            >
              Jenis publikasi DTPS
            </label>
            <span
              aria-live="polite"
              className="inline-flex items-center gap-1 text-[11px] font-semibold"
            >
              {statusSimpan === "menyimpan" && (
                <span className="inline-flex items-center gap-1 text-[var(--color-primary-strong)]">
                  <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                  Menyimpan...
                </span>
              )}
              {statusSimpan === "tersimpan" && (
                <span className="inline-flex items-center gap-1 text-[var(--color-success-text)]">
                  <Check className="size-3" aria-hidden="true" />
                  Tersimpan
                </span>
              )}
            </span>
          </div>
          <div className="relative mt-1">
            <select
              id={jenisId}
              value={jenis}
              disabled={statusSimpan === "menyimpan"}
              onChange={(e) => saatJenisBerubah(e.target.value)}
              className={cn(
                "min-h-11 w-full appearance-none rounded-lg border bg-[var(--color-bg-surface)] py-2 pl-2.5 pr-8 text-xs font-semibold leading-4 text-[var(--color-text-ink)] disabled:opacity-60",
                lengkap
                  ? "border-[var(--color-border-strong)]"
                  : "border-[var(--color-warning-text)] bg-[var(--color-tint-accent)]/45",
              )}
            >
              <option value="">Belum dikategorikan</option>
              {DAFTAR_JENIS_PUBLIKASI_DTPS.map((opsi) => (
                <option key={opsi.kode} value={opsi.kode}>
                  {opsi.no}. {opsi.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[var(--color-text-secondary)]"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {statusSimpan === "butuh_jenis" && (
        <p className="text-xs font-medium text-[var(--color-warning-text)]">
          Pilih jenis publikasi DTPS (1-10) untuk menyimpan kategori ini.
        </p>
      )}

      {pesanGalat && (
        <p role="alert" className="text-xs font-medium text-[var(--color-danger-solid)]">
          {pesanGalat}
        </p>
      )}
    </div>
  );
}
