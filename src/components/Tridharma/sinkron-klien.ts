"use client";

import * as React from "react";

/**
 * Logika sinkron di browser, dipakai tombol di halaman tridarma dan tabel halaman Dosen
 * (PRD 8.2 dan 8.4). Hanya memanggil route Next.js, tidak pernah layanan Python langsung.
 */

export type Pesan = { ok: boolean; teks: string };
export type KesiapanServer = "cek" | "siap" | "belum-siap";
/** Bentuk `data` dari route status: satu dosen, atau `?semua=true` yang berisi `items` (PRD 8.4). */
export type DataStatus = {
  sync_status?: string | null;
  berjalan?: boolean;
  items?: { sinta_id: string | null; sync_status: string | null }[];
};
type Respons = { message?: unknown; data?: DataStatus };

const JEDA_HEALTH_MS = 5000;
const MAKS_CEK_HEALTH = 12;
const JEDA_STATUS_MS = 6000;
const MAKS_CEK_STATUS = 100;

const tunggu = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function bacaJson(res: Response): Promise<Respons | null> {
  return res.json().catch(() => null);
}

export function pesanDari(body: Respons | null, cadangan: string): string {
  return typeof body?.message === "string" ? body.message : cadangan;
}

// Respons status berbentuk { data: { sync_status, ... } } (PRD 8.4).
export async function bacaStatus(url: string) {
  const res = await fetch(url, { cache: "no-store" });
  const body = await bacaJson(res);
  return { res, body, status: body?.data };
}

function pesanHasil(status: string | null | undefined): Pesan {
  if (status === "SUCCESS") return { ok: true, teks: "Sinkronisasi selesai." };
  if (status === "PARTIAL") {
    return { ok: false, teks: "Sinkronisasi selesai sebagian." };
  }
  if (status === "FAILED") return { ok: false, teks: "Sinkronisasi gagal." };
  return { ok: false, teks: "Sinkron tidak berjalan. Coba tekan tombol lagi." };
}

/**
 * Membaca status sampai tidak lagi IN_PROGRESS. `selesai` benar bila status akhir terbaca, jadi halaman
 * perlu dimuat ulang. Mengembalikan null bila dibatalkan.
 */
export async function pantauStatus(
  url: string,
  batal: () => boolean,
  opsi: {
    maksCek?: number;
    /** Dipanggil tiap kali status masih berjalan. */
    saatBerjalan?: (data: DataStatus) => void;
    /** Pesan akhir selain pesan bawaan untuk satu dosen. */
    ringkas?: (data: DataStatus) => Pesan;
  } = {},
): Promise<{ pesan: Pesan; selesai: boolean } | null> {
  const { maksCek = MAKS_CEK_STATUS, saatBerjalan, ringkas = (d) => pesanHasil(d.sync_status) } = opsi;
  for (let i = 0; i < maksCek; i++) {
    await tunggu(JEDA_STATUS_MS);
    if (batal()) return null;

    let hasil: Awaited<ReturnType<typeof bacaStatus>>;
    try {
      hasil = await bacaStatus(url);
    } catch {
      continue;
    }
    if (batal()) return null;

    const { res, body, status } = hasil;
    if ([400, 401, 403, 404].includes(res.status)) {
      const teks = pesanDari(body, `Status sinkron ditolak (${res.status}).`);
      return { pesan: { ok: false, teks }, selesai: false };
    }
    if (!status) continue;
    if (status.berjalan || status.sync_status === "IN_PROGRESS") {
      saatBerjalan?.(status);
      continue;
    }

    return { pesan: ringkas(status), selesai: true };
  }
  const teks = "Sinkron belum selesai. Muat ulang halaman nanti untuk melihat hasilnya.";
  return { pesan: { ok: false, teks }, selesai: false };
}

/**
 * Ping warm-up (PRD 8.2). Server baru dianggap siap setelah /api/crawler/health membalas 200.
 * Bila `aktif` salah (pengguna tidak boleh sinkron), layanan tidak dibangunkan.
 */
export function useKesiapanServer(aktif: boolean) {
  const [server, setServer] = React.useState<KesiapanServer>("cek");
  const [pesan, setPesan] = React.useState<Pesan | null>(null);

  React.useEffect(() => {
    if (!aktif) return;
    let batal = false;

    (async () => {
      for (let i = 0; i < MAKS_CEK_HEALTH; i++) {
        try {
          const res = await fetch("/api/crawler/health", { cache: "no-store" });
          if (batal) return;
          if (res.ok) {
            setServer("siap");
            return;
          }
          // Galat yang tidak akan pulih dengan mengulang.
          if ([401, 403, 500].includes(res.status)) {
            const body = await bacaJson(res);
            if (batal) return;
            setPesan({ ok: false, teks: pesanDari(body, `Server menolak (${res.status}).`) });
            setServer("belum-siap");
            return;
          }
        } catch {
          // Jaringan terputus sesaat: coba lagi.
        }
        await tunggu(JEDA_HEALTH_MS);
        if (batal) return;
      }
      setPesan({ ok: false, teks: "Server belum merespons. Muat ulang halaman untuk mencoba lagi." });
      setServer("belum-siap");
    })();

    return () => {
      batal = true;
    };
  }, [aktif]);

  return { server, pesan };
}
