"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, Users } from "lucide-react";

import { cn } from "@/lib/utils";
import DataTable, { type DataTableColumn } from "@/components/Arsip/DataTable";
import {
  bacaJson,
  bacaStatus,
  pantauStatus,
  pesanDari,
  useKesiapanServer,
  type DataStatus,
  type Pesan,
} from "@/components/Tridharma/sinkron-klien";

export type BarisDosen = {
  id: number;
  sinta_id: string | null;
  nama: string | null;
  sync_status: string | null;
  /** Sudah diformat di server (WIB). */
  terakhir: string | null;
  /** Terisi bila masih menunggu aturan 7 hari. */
  bisaLagi: string | null;
};

type Halaman = { page: number; totalPages: number; from: number; to: number; total: number };

const STATUS: Record<string, { label: string; warna: string }> = {
  SUCCESS: { label: "Berhasil", warna: "bg-[var(--color-tint-neutral)] text-[var(--color-success-text)]" },
  PARTIAL: { label: "Sebagian", warna: "bg-[var(--color-tint-accent)] text-[var(--color-warning-text)]" },
  FAILED: { label: "Gagal", warna: "bg-[var(--color-tint-neutral)] text-[var(--color-danger-solid)]" },
  IN_PROGRESS: { label: "Sedang berjalan", warna: "bg-[var(--color-tint-secondary)] text-[var(--color-primary-strong)]" },
};
const BELUM = { label: "Belum pernah", warna: "bg-[var(--color-tint-neutral)] text-[var(--color-text-ink)]" };

const SEMUA = "semua";
const URL_SEMUA = "/api/dosen/sinkron/status?semua=true";
// Sinkron semua berjalan berurutan per dosen, jadi dipantau lebih lama (sekitar 1 jam).
const MAKS_CEK_SEMUA = 600;

const sedangBerjalan = (data: DataStatus) =>
  (data.items ?? []).filter((i) => i.sync_status === "IN_PROGRESS");

function ringkasSemua(data: DataStatus, diproses: string[]): Pesan {
  const hasil = (data.items ?? []).filter((i) => i.sinta_id && diproses.includes(i.sinta_id));
  // Daftar yang diproses tidak diketahui bila halaman dibuka saat sinkron sudah berjalan.
  if (hasil.length === 0) {
    return { ok: true, teks: "Sinkron semua dosen selesai. Lihat status tiap dosen di tabel." };
  }
  const jumlah = (s: string) => hasil.filter((i) => i.sync_status === s).length;
  const berhasil = jumlah("SUCCESS");
  return {
    ok: berhasil === hasil.length,
    teks: `Sinkron semua dosen selesai: ${berhasil} berhasil, ${jumlah("PARTIAL")} sebagian, ${jumlah("FAILED")} gagal.`,
  };
}

const namaTampil = (b: BarisDosen) => b.nama ?? `SINTA ID ${b.sinta_id ?? "-"}`;

export default function PanelDosen({
  baris,
  bolehSinkron,
  halaman,
  nomorAwal,
  galat,
}: {
  baris: BarisDosen[];
  /** Hanya Staff Kaprodi. Kaprodi melihat halaman dengan semua tombol nonaktif. */
  bolehSinkron: boolean;
  halaman: Halaman;
  nomorAwal: number;
  galat?: string;
}) {
  const router = useRouter();
  const { server, pesan: pesanServer } = useKesiapanServer(bolehSinkron);
  const [memulai, setMemulai] = React.useState<string | null>(null);
  // Target berupa sinta_id satu dosen, atau SEMUA.
  const [target, setTarget] = React.useState<string | null>(null);
  const [pesan, setPesan] = React.useState<(Pesan & { target: string }) | null>(null);
  const diproses = React.useRef<string[]>([]);
  const dialog = React.useRef<HTMLDialogElement>(null);
  const sibuk = memulai ?? target;

  // Halaman bisa dibuka saat sinkron masih berjalan, termasuk untuk dosen di halaman tabel lain.
  React.useEffect(() => {
    if (!bolehSinkron) return;
    let batal = false;

    (async () => {
      try {
        const { status } = await bacaStatus(URL_SEMUA);
        const jalan = status ? sedangBerjalan(status) : [];
        if (batal || jalan.length === 0) return;
        setTarget(jalan.length === 1 ? (jalan[0].sinta_id ?? SEMUA) : SEMUA);
      } catch {
        // Status tidak terbaca: server tetap menolak sinkron ganda dengan 409.
      }
    })();

    return () => {
      batal = true;
    };
  }, [bolehSinkron]);

  React.useEffect(() => {
    if (!target) return;
    let batal = false;
    let tersisa: number | null = null;

    (async () => {
      const url =
        target === SEMUA ? URL_SEMUA : `/api/dosen/sinkron/status?sinta_id=${encodeURIComponent(target)}`;
      const hasil = await pantauStatus(
        url,
        () => batal,
        target === SEMUA
          ? {
              maksCek: MAKS_CEK_SEMUA,
              // Tabel diperbarui setiap kali jumlah yang masih berjalan berubah.
              saatBerjalan: (data) => {
                const jumlah = sedangBerjalan(data).length;
                if (jumlah !== tersisa) router.refresh();
                tersisa = jumlah;
              },
              ringkas: (data) => ringkasSemua(data, diproses.current),
            }
          : {},
      );
      if (!hasil || batal) return;
      setPesan({ ...hasil.pesan, target });
      setTarget(null);
      if (hasil.selesai) router.refresh();
    })();

    return () => {
      batal = true;
    };
  }, [target, router]);

  async function mulai(tujuan: string) {
    setPesan(null);
    setMemulai(tujuan);
    diproses.current = [];
    try {
      const res = await fetch("/api/staff-kaprodi/sinkron", {
        method: "POST",
        headers: { "content-type": "application/json" },
        // Body tanpa sinta_id berarti semua dosen (PRD 8.4).
        body: JSON.stringify(tujuan === SEMUA ? {} : { sinta_id: tujuan }),
      });
      const body = await bacaJson(res);
      let teks = pesanDari(body, `Sinkron ditolak (${res.status}).`);
      if (tujuan === SEMUA && res.status === 202) {
        const data = body?.data as { diproses?: string[]; dilewati?: unknown[] } | undefined;
        diproses.current = data?.diproses ?? [];
        teks = `${teks}: ${diproses.current.length} dosen diproses, ${data?.dilewati?.length ?? 0} dilewati (aturan 7 hari).`;
      }
      setPesan({ ok: res.ok, teks, target: tujuan });
      // Hanya 202 yang berarti crawl dimulai. 200 berarti dilewati aturan 7 hari.
      if (res.status === 202) setTarget(tujuan);
      if (res.ok) router.refresh();
    } catch {
      setPesan({ ok: false, teks: "Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.", target: tujuan });
    } finally {
      setMemulai(null);
    }
  }

  const barisPesan = pesan && baris.find((b) => b.sinta_id === pesan.target);
  const semuaBerjalan = sibuk === SEMUA;

  const columns: DataTableColumn<BarisDosen>[] = [
    {
      key: "no",
      header: "No",
      headerClassName: "w-[64px]",
      cellClassName: "text-xs font-semibold text-[var(--color-text-ink)]",
      render: (_b, i) => nomorAwal + i,
    },
    {
      key: "nama",
      header: "Nama",
      cellClassName: "whitespace-normal text-sm font-semibold leading-5 text-[var(--color-text-ink)]",
      render: (b) =>
        b.nama ?? (
          <>
            Nama belum tersedia
            <span className="block text-xs font-normal text-[var(--color-text-secondary)]">
              SINTA ID {b.sinta_id ?? "-"}
            </span>
          </>
        ),
    },
    {
      key: "status",
      header: "Status",
      render: (b) => {
        const status = b.sinta_id && b.sinta_id === sibuk ? "IN_PROGRESS" : b.sync_status;
        const gaya = (status && STATUS[status]) || BELUM;
        return (
          <span
            className={cn(
              "inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold leading-[14px] tracking-[0.44px]",
              gaya.warna,
            )}
          >
            {gaya.label}
          </span>
        );
      },
    },
    {
      key: "terakhir",
      header: "Terakhir Tarik Data",
      cellClassName: "whitespace-nowrap text-xs font-semibold text-[var(--color-text-ink)]",
      render: (b) => b.terakhir ?? "-",
    },
    {
      key: "aksi",
      header: "Aksi",
      render: (b) => {
        // Kaprodi tidak memantau status, jadi tombolnya tidak pernah berputar. Statusnya ada di kolom Status.
        const berjalanIni =
          b.sinta_id !== null &&
          (b.sinta_id === sibuk || (semuaBerjalan && b.sync_status === "IN_PROGRESS"));
        const nonaktif =
          !bolehSinkron || !b.sinta_id || sibuk !== null || server !== "siap" || b.bisaLagi !== null;
        const label = berjalanIni ? "Menyinkronkan..." : "Tarik Data SINTA";
        return (
          <div className="flex flex-col items-start gap-1">
            <button
              type="button"
              onClick={() => b.sinta_id && mulai(b.sinta_id)}
              disabled={nonaktif}
              aria-label={`${label} untuk ${namaTampil(b)}`}
              className="inline-flex h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-[var(--color-tint-secondary)] px-4 text-xs font-semibold tracking-[0.24px] text-[var(--color-primary-strong)] hover:bg-[var(--color-tint-sky)] disabled:cursor-not-allowed disabled:opacity-60 lg:h-10"
            >
              <RefreshCw
                className={cn("size-3.5", berjalanIni && "animate-spin motion-reduce:animate-none")}
                aria-hidden
              />
              {label}
            </button>
            {bolehSinkron && b.bisaLagi && !berjalanIni && (
              <span className="text-xs text-[var(--color-text-secondary)]">Bisa lagi {b.bisaLagi}</span>
            )}
          </div>
        );
      },
    },
  ];

  const keterangan = !bolehSinkron
    ? "Anda hanya dapat melihat. Penarikan data dosen dilakukan oleh Staff Kaprodi."
    : server === "cek"
      ? "Server sedang bersiap..."
      : "Satu penarikan data berjalan pada satu waktu.";

  return (
    <div className="flex flex-col gap-2">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <section
          aria-label="Ringkasan dosen"
          className="flex items-center gap-5 rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-sm"
        >
          <span className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-[var(--color-tint-primary)] text-[var(--color-primary-strong)]">
            <Users className="size-8" aria-hidden />
          </span>
          <div>
            <p className="text-sm font-semibold leading-5 text-[var(--color-text-secondary)]">Total Dosen</p>
            <p className="font-heading text-[40px] font-bold leading-[48px] tracking-[-1px] text-[var(--color-text-ink)]">
              {galat ? "-" : halaman.total}
            </p>
          </div>
        </section>
        <button
          type="button"
          onClick={() => dialog.current?.showModal()}
          disabled={!bolehSinkron || sibuk !== null || server !== "siap" || halaman.total === 0}
          className="inline-flex h-11 cursor-pointer sm:self-center items-center justify-center gap-2 rounded-xl bg-[var(--color-primary-strong)] px-6 text-sm font-semibold text-[var(--color-text-inverse)] shadow-sm hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 sm:min-w-60"
        >
          <RefreshCw
            className={cn("size-4", semuaBerjalan && "animate-spin motion-reduce:animate-none")}
            aria-hidden
          />
          {semuaBerjalan ? "Menyinkronkan semua..." : "Tarik Data Semua Dosen"}
        </button>
      </div>

      <dialog
        ref={dialog}
        aria-labelledby="judul-sinkron-semua"
        aria-describedby="isi-sinkron-semua"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 text-[var(--color-text-ink)] shadow-lg backdrop:bg-black/45 dark:backdrop:bg-black/65"
      >
        <h2 id="judul-sinkron-semua" className="font-heading text-lg font-bold leading-7">
          Tarik data semua dosen?
        </h2>
        <p id="isi-sinkron-semua" className="mt-2 text-sm leading-6 text-[var(--color-text-secondary)]">
          Dosen yang berhasil ditarik dalam 7 hari terakhir akan dilewati. Prosesnya bisa memakan beberapa
          menit, dan selama itu penarikan data lain ditolak.
        </p>
        <form method="dialog" className="mt-6 flex flex-wrap justify-end gap-2">
          <button
            type="submit"
            autoFocus
            className="inline-flex h-11 cursor-pointer items-center rounded-lg bg-[var(--color-tint-neutral)] px-4 text-sm font-semibold hover:bg-[var(--color-tint-secondary)]"
          >
            Batal
          </button>
          {/* Ditutup lewat close(): tombol ini langsung nonaktif saat sinkron mulai, jadi form tidak terkirim. */}
          <button
            type="button"
            onClick={() => {
              dialog.current?.close();
              mulai(SEMUA);
            }}
            disabled={sibuk !== null}
            className="inline-flex h-11 cursor-pointer items-center rounded-lg bg-[var(--color-primary-strong)] px-4 text-sm font-semibold text-[var(--color-text-inverse)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Ya, tarik semua
          </button>
        </form>
      </dialog>

      <p className="text-[13px] leading-[18px] text-[var(--color-text-secondary)]">{keterangan}</p>
      {pesanServer && (
        <p role="status" className="text-sm text-[var(--color-danger-solid)]">
          {pesanServer.teks}
        </p>
      )}
      {pesan && (
        <p
          role="status"
          className={cn(
            "text-sm font-semibold",
            pesan.ok ? "text-[var(--color-success-text)]" : "text-[var(--color-danger-solid)]",
          )}
        >
          {barisPesan ? `${namaTampil(barisPesan)}: ` : ""}
          {pesan.teks}
        </p>
      )}

      <DataTable
        minWidthClassName="min-w-[720px]"
        icon={<Users className="size-4 text-[var(--color-primary-strong)]" aria-hidden />}
        title="Daftar Dosen"
        columns={columns}
        data={baris}
        getRowKey={(b) => b.id}
        error={galat}
        emptyState={{
          icon: <Users className="size-6" aria-hidden />,
          title: "Belum ada dosen terdaftar",
          description: "Dosen muncul di sini setelah mengisi SINTA ID di akunnya.",
        }}
        pagination={
          halaman.total > 0
            ? {
                ...halaman,
                itemLabel: "dosen",
                buildHref: (p) => (p === 1 ? "/tridharma/dosen" : `/tridharma/dosen?page=${p}`),
              }
            : undefined
        }
      />
    </div>
  );
}
