import { NextRequest } from "next/server";
import {
  BUKU_PUBLIC_SELECT,
  parseCreateBukuPayload,
  PESAN_BUKU_DITAUTKAN,
  PESAN_BUKU_DUPLIKAT,
} from "@/lib/buku";
import { pilihSerupa } from "@/lib/serupa";
import { db } from "@/lib/db";
import { handleTridarmaPost, SUMBER_MANUAL } from "@/lib/tridarma";
import { jawabDaftar, parseDaftarFilters } from "@/lib/tridarma-baca";
import { daftarBuku } from "@/lib/tridarma-data";

// Terbuka untuk semua peran, termasuk Umum tanpa login (PRD 5.9). Parameter: dosen_id, tahun, kategori, q, page, pageSize.
export async function GET(request: NextRequest) {
  return jawabDaftar(
    parseDaftarFilters(request.nextUrl.searchParams, { untuk: "buku" }),
    (f, session) => daftarBuku(f, session),
    "buku",
  );
}

export async function POST(request: NextRequest) {
  return handleTridarmaPost(request, {
    namaObjekPenulis: "data buku",
    objekLog: "buku",
    pesanDuplikat: PESAN_BUKU_DUPLIKAT,
    pesanDitautkan: PESAN_BUKU_DITAUTKAN,
    pesanBerhasilTambah: "Buku berhasil ditambahkan.",
    pesanGagalTambah: "Gagal menambah buku.",
    logLabel: "POST /api/tridarma/buku",
    parsePayload: parseCreateBukuPayload,
    findByKunci: async (kunci, dosenId, data) => {
      const select = {
        id: true,
        judul: true,
        penulis: true,
        buku_dosen: {
          where: { dosen_id: dosenId },
          select: { dosen_id: true },
        },
        isbn: true,
      } as const;
      let existing = await db.buku.findUnique({ where: { kunci }, select });
      if (!existing) {
        const calon = await db.buku.findMany({ where: { tahun: data.tahun }, select });
        existing = pilihSerupa(calon, data.judul, data.isbn, (baris) => baris.isbn);
      }
      if (!existing) return null;
      return {
        id: existing.id,
        judul: existing.judul,
        sudahTertaut: existing.buku_dosen.length > 0,
        teksNama: existing.penulis,
      };
    },
    createTautan: (bukuId, dosenId, client) =>
      client.bukuDosen.create({
        data: { buku_id: bukuId, dosen_id: dosenId },
      }),
    simpanNama: (id, teksNama, client) =>
      client.buku.update({
        where: { id },
        data: { penulis: teksNama, sumber: SUMBER_MANUAL },
      }),
    createData: (data, kunci, dosenId) =>
      db.buku.create({
        data: {
          ...data,
          kunci,
          sumber: SUMBER_MANUAL,
          buku_dosen: {
            create: { dosen_id: dosenId },
          },
        },
        select: BUKU_PUBLIC_SELECT,
      }),
  });
}
