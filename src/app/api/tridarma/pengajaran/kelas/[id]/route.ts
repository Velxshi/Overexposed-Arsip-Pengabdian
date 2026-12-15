import { NextRequest, NextResponse } from "next/server";
import { ApiError, apiError, handleApiError } from "@/lib/api-error";
import { db } from "@/lib/db";
import { catatLog } from "@/lib/log-aktivitas";
import {
  KELAS_PUBLIC_SELECT,
  parsePatchKelasPayload,
  PESAN_KELAS_DUPLIKAT,
  requireDosenPengajaranWriter,
  requirePengajaranViewer,
} from "@/lib/pengajaran";
import { parseTridarmaIdParam, parseTridarmaJsonBody } from "@/lib/tridarma";
import type { KonteksRute } from "@/lib/tridarma-baca";

export async function GET(_request: NextRequest, { params }: KonteksRute) {
  const auth = await requirePengajaranViewer("detail kelas");
  if (!auth.ok) return auth.response;

  const id = parseTridarmaIdParam((await params).id);
  if (id === null) {
    return apiError.badRequest({ field: "ID kelas" });
  }

  try {
    const kelas = await db.kelas.findUnique({
      where: { id },
      include: {
        matkul: {
          select: { id: true, kode: true, nama: true, sks: true },
        },
        dosen: {
          select: { id: true, nama: true, sinta_id: true },
        },
        berkas: {
          orderBy: [{ id: "asc" }],
        },
      },
    });

    if (!kelas) {
      throw ApiError.notFound({ resource: "kelas" });
    }

    // TODO(PRD 12 #15): Keputusan terbuka apakah Dosen boleh melihat kelas milik dosen lain.
    // Sampai dikonfirmasi, Dosen hanya boleh melihat kelas miliknya sendiri.
    if (auth.role === "Dosen" && kelas.dosen_id !== auth.dosenId) {
      throw ApiError.forbidden({ action: "melihat kelas dosen lain" });
    }

    return NextResponse.json({ data: kelas });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "GET /api/tridarma/pengajaran/kelas/[id]",
      context: { action: "mengambil detail kelas" },
    });
  }
}

export async function PATCH(request: NextRequest, { params }: KonteksRute) {
  const auth = await requireDosenPengajaranWriter("data kelas");
  if (!auth.ok) return auth.response;

  const id = parseTridarmaIdParam((await params).id);
  if (id === null) {
    return apiError.badRequest({ field: "ID kelas" });
  }

  const jsonBody = await parseTridarmaJsonBody(request);
  if (!jsonBody.ok) return jsonBody.response;

  const parsed = parsePatchKelasPayload(jsonBody.data);
  if (!parsed.ok) {
    return apiError.badRequest(parsed.message);
  }

  try {
    const existing = await db.kelas.findUnique({
      where: { id },
      select: {
        id: true,
        matkul_id: true,
        dosen_id: true,
        tahun_ajaran: true,
        semester: true,
      },
    });

    if (!existing) {
      throw ApiError.notFound({ resource: "kelas" });
    }

    if (existing.dosen_id !== auth.dosenId) {
      throw ApiError.forbidden({ action: "mengubah kelas ini" });
    }

    const nextMatkulId = parsed.data.matkul_id ?? existing.matkul_id;
    if (nextMatkulId !== existing.matkul_id) {
      const matkul = await db.matkul.findUnique({
        where: { id: nextMatkulId },
        select: { id: true },
      });
      if (!matkul) {
        throw ApiError.notFound({ resource: "mata kuliah" });
      }
    }

    const nextTahunAjaran = parsed.data.tahun_ajaran ?? existing.tahun_ajaran;
    const nextSemester = parsed.data.semester ?? existing.semester;

    const duplicate = await db.kelas.findUnique({
      where: {
        matkul_id_dosen_id_tahun_ajaran_semester: {
          matkul_id: nextMatkulId,
          dosen_id: existing.dosen_id,
          tahun_ajaran: nextTahunAjaran,
          semester: nextSemester,
        },
      },
      select: { id: true },
    });

    if (duplicate && duplicate.id !== existing.id) {
      throw ApiError.conflict(PESAN_KELAS_DUPLIKAT);
    }

    const updated = await db.kelas.update({
      where: { id },
      data: parsed.data,
      select: KELAS_PUBLIC_SELECT,
    });

    await catatLog({
      userId: auth.session.sub,
      userNama: auth.session.name,
      modul: "7",
      aksi: "ubah",
      objek: "kelas",
      detail: `${updated.matkul.kode} (${updated.tahun_ajaran} ${updated.semester})`,
    });

    const { _count, ...kelas } = updated;
    return NextResponse.json({
      message: "Kelas berhasil diperbarui.",
      data: { ...kelas, jumlah_berkas: _count.berkas },
    });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "PATCH /api/tridarma/pengajaran/kelas/[id]",
      context: { resource: "kelas", action: "memperbarui kelas" },
      prisma: { P2002: PESAN_KELAS_DUPLIKAT },
    });
  }
}

export async function DELETE(_request: NextRequest, { params }: KonteksRute) {
  const auth = await requireDosenPengajaranWriter("data kelas");
  if (!auth.ok) return auth.response;

  const id = parseTridarmaIdParam((await params).id);
  if (id === null) {
    return apiError.badRequest({ field: "ID kelas" });
  }

  try {
    const existing = await db.kelas.findUnique({
      where: { id },
      select: {
        id: true,
        dosen_id: true,
        tahun_ajaran: true,
        semester: true,
        matkul: {
          select: { kode: true },
        },
      },
    });

    if (!existing) {
      throw ApiError.notFound({ resource: "kelas" });
    }

    if (existing.dosen_id !== auth.dosenId) {
      throw ApiError.forbidden({ action: "menghapus kelas ini" });
    }

    await db.kelas.delete({ where: { id } });

    await catatLog({
      userId: auth.session.sub,
      userNama: auth.session.name,
      modul: "7",
      aksi: "hapus",
      objek: "kelas",
      detail: `${existing.matkul.kode} (${existing.tahun_ajaran} ${existing.semester})`,
    });

    return NextResponse.json({
      message: "Kelas berhasil dihapus.",
      data: { id: existing.id },
    });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "DELETE /api/tridarma/pengajaran/kelas/[id]",
      context: { resource: "kelas", action: "menghapus kelas" },
    });
  }
}
