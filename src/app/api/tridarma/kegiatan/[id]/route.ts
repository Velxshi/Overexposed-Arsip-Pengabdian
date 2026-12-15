import { NextRequest, NextResponse } from "next/server";
import { ApiError, apiError, handleApiError } from "@/lib/api-error";
import { db } from "@/lib/db";
import { PESAN_KEGIATAN_DUPLIKAT, parsePatchKegiatanPayload } from "@/lib/kegiatan";
import { ubahKegiatan } from "@/lib/kegiatan-tulis";
import {
  handleTridarmaDelete,
  parseTridarmaIdParam,
  parseTridarmaJsonBody,
  requireTridarmaWriter,
} from "@/lib/tridarma";
import { jawabDetail, type KonteksRute } from "@/lib/tridarma-baca";
import { detailKegiatan } from "@/lib/tridarma-data";

export async function GET(_request: Request, { params }: KonteksRute) {
  const { id } = await params;
  return jawabDetail(id, (itemId, session) => detailKegiatan(itemId, session), "kegiatan");
}

// Ubah kegiatan milik sendiri (tertaut lewat kegiatan_anggota), data `sinta` maupun `manual` (PRD 5.7).
// Data `sinta` yang diubah menjadi `manual`. Daftar `tim` boleh diubah, dosen terdaftar lain tidak ikut terhapus.
export async function PATCH(request: NextRequest, { params }: KonteksRute) {
  const auth = await requireTridarmaWriter("data kegiatan");
  if (!auth.ok) return auth.response;

  const id = parseTridarmaIdParam((await params).id);
  if (id === null) {
    return apiError.badRequest({ field: "ID kegiatan" });
  }

  const jsonBody = await parseTridarmaJsonBody(request);
  if (!jsonBody.ok) return jsonBody.response;

  const parsed = parsePatchKegiatanPayload(jsonBody.data);
  if (!parsed.ok) {
    return apiError.badRequest(parsed.message);
  }

  try {
    const hasil = await ubahKegiatan({
      pengguna: { session: auth.session, dosenId: auth.dosenId },
      id,
      patch: parsed.data,
      tim: parsed.tim,
    });
    if (hasil.status >= 400) {
      throw ApiError.fromStatus(
        hasil.status,
        typeof hasil.body.message === "string" ? hasil.body.message : undefined,
      );
    }
    return NextResponse.json(hasil.body, { status: hasil.status });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "PATCH /api/tridarma/kegiatan/[id]",
      context: { resource: "kegiatan", action: "memperbarui kegiatan" },
      prisma: { P2002: PESAN_KEGIATAN_DUPLIKAT },
    });
  }
}

// Hapus: melepas tautan pengguna. Kegiatan ikut terhapus hanya bila tidak ada lagi dosen terdaftar yang tertaut (PRD 5.7).
export async function DELETE(_request: NextRequest, { params }: KonteksRute) {
  return handleTridarmaDelete((await params).id, {
    namaObjekPenulis: "data kegiatan",
    labelId: "ID kegiatan",
    objekLog: "kegiatan",
    pesanTidakDitemukan: "Kegiatan tidak ditemukan.",
    pesanTidakDiizinkan:
      "Anda tidak memiliki izin untuk menghapus kegiatan ini.",
    pesanTerhapus: "Kegiatan berhasil dihapus.",
    pesanTautanTerhapus: "Tautan kegiatan dari akun Anda berhasil dihapus.",
    pesanGagalHapus: "Gagal menghapus kegiatan.",
    logLabel: "DELETE /api/tridarma/kegiatan/[id]",
    findExisting: async (id, dosenId) => {
      const existing = await db.kegiatan.findUnique({
        where: { id },
        select: {
          id: true,
          judul: true,
          anggota: { select: { dosen_id: true } },
        },
      });
      if (!existing) return null;
      return {
        id: existing.id,
        judul: existing.judul,
        tertautKePengguna: existing.anggota.some(
          (row) => row.dosen_id === dosenId,
        ),
      };
    },
    hapusTautanAtauData: (id, dosenId) =>
      db.$transaction(async (tx) => {
        await tx.kegiatanAnggota.deleteMany({
          where: { kegiatan_id: id, dosen_id: dosenId },
        });
        const sisa = await tx.kegiatanAnggota.count({
          where: { kegiatan_id: id, dosen_id: { not: null } },
        });
        if (sisa === 0) {
          await tx.kegiatan.delete({ where: { id } });
          return true;
        }
        return false;
      }),
  });
}
