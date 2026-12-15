import { NextRequest, NextResponse } from "next/server";
import { ApiError, apiError, handleApiError } from "@/lib/api-error";
import { db } from "@/lib/db";
import { catatLog } from "@/lib/log-aktivitas";
import {
  isMatkulKodeTaken,
  MATKUL_PUBLIC_SELECT,
  parsePatchMatkulPayload,
  PESAN_MATKUL_DIPAKAI,
  PESAN_MATKUL_DUPLIKAT,
  requireMatkulManager,
  requirePengajaranViewer,
} from "@/lib/pengajaran";
import { parseTridarmaIdParam, parseTridarmaJsonBody } from "@/lib/tridarma";
import type { KonteksRute } from "@/lib/tridarma-baca";

export async function GET(_request: NextRequest, { params }: KonteksRute) {
  const auth = await requirePengajaranViewer("detail mata kuliah");
  if (!auth.ok) return auth.response;

  const id = parseTridarmaIdParam((await params).id);
  if (id === null) {
    return apiError.badRequest({ field: "ID mata kuliah" });
  }

  try {
    const row = await db.matkul.findUnique({
      where: { id },
      select: MATKUL_PUBLIC_SELECT,
    });

    if (!row) {
      throw ApiError.notFound({ resource: "mata kuliah" });
    }

    const { _count, ...matkul } = row;
    return NextResponse.json({
      data: { ...matkul, jumlah_kelas: _count.kelas },
    });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "GET /api/tridarma/pengajaran/matkul/[id]",
      context: { action: "mengambil detail mata kuliah" },
    });
  }
}

export async function PATCH(request: NextRequest, { params }: KonteksRute) {
  const auth = await requireMatkulManager();
  if (!auth.ok) return auth.response;

  const id = parseTridarmaIdParam((await params).id);
  if (id === null) {
    return apiError.badRequest({ field: "ID mata kuliah" });
  }

  const jsonBody = await parseTridarmaJsonBody(request);
  if (!jsonBody.ok) return jsonBody.response;

  const parsed = parsePatchMatkulPayload(jsonBody.data);
  if (!parsed.ok) {
    return apiError.badRequest(parsed.message);
  }

  try {
    const existing = await db.matkul.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw ApiError.notFound({ resource: "mata kuliah" });
    }

    if (
      parsed.data.kode &&
      (await isMatkulKodeTaken(parsed.data.kode, id))
    ) {
      throw ApiError.conflict(PESAN_MATKUL_DUPLIKAT);
    }

    const updated = await db.matkul.update({
      where: { id },
      data: parsed.data,
      select: MATKUL_PUBLIC_SELECT,
    });

    await catatLog({
      userId: auth.session.sub,
      userNama: auth.session.name,
      modul: "7",
      aksi: "ubah",
      objek: "matkul",
      detail: `${updated.kode} - ${updated.nama}`,
    });

    const { _count, ...matkul } = updated;
    return NextResponse.json({
      message: "Mata kuliah berhasil diperbarui.",
      data: { ...matkul, jumlah_kelas: _count.kelas },
    });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "PATCH /api/tridarma/pengajaran/matkul/[id]",
      context: { resource: "mata kuliah", action: "memperbarui mata kuliah" },
      prisma: { P2002: PESAN_MATKUL_DUPLIKAT },
    });
  }
}

export async function DELETE(_request: NextRequest, { params }: KonteksRute) {
  const auth = await requireMatkulManager();
  if (!auth.ok) return auth.response;

  const id = parseTridarmaIdParam((await params).id);
  if (id === null) {
    return apiError.badRequest({ field: "ID mata kuliah" });
  }

  try {
    const existing = await db.matkul.findUnique({
      where: { id },
      select: MATKUL_PUBLIC_SELECT,
    });

    if (!existing) {
      throw ApiError.notFound({ resource: "mata kuliah" });
    }

    if (existing._count.kelas > 0) {
      throw ApiError.conflict(PESAN_MATKUL_DIPAKAI);
    }

    await db.matkul.delete({ where: { id } });

    await catatLog({
      userId: auth.session.sub,
      userNama: auth.session.name,
      modul: "7",
      aksi: "hapus",
      objek: "matkul",
      detail: `${existing.kode} - ${existing.nama}`,
    });

    return NextResponse.json({
      message: "Mata kuliah berhasil dihapus.",
      data: {
        id: existing.id,
        kode: existing.kode,
        nama: existing.nama,
      },
    });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "DELETE /api/tridarma/pengajaran/matkul/[id]",
      context: { resource: "mata kuliah", action: "menghapus mata kuliah" },
      prisma: { P2003: PESAN_MATKUL_DIPAKAI },
    });
  }
}
