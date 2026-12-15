import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { ApiError, apiError, handleApiError } from "@/lib/api-error";
import { db } from "@/lib/db";
import { catatLog } from "@/lib/log-aktivitas";
import {
  isMatkulKodeTaken,
  MATKUL_PUBLIC_SELECT,
  parseCreateMatkulPayload,
  PESAN_MATKUL_DUPLIKAT,
  requireMatkulManager,
  requirePengajaranViewer,
} from "@/lib/pengajaran";
import { parseTridarmaJsonBody } from "@/lib/tridarma";

// Lihat daftar matkul (PRD 5.4): Dosen, Kaprodi, dan Staff Kaprodi / Admin. Mahasiswa dan Umum ditolak.
export async function GET(request: NextRequest) {
  const auth = await requirePengajaranViewer("daftar mata kuliah");
  if (!auth.ok) return auth.response;

  const search = (
    request.nextUrl.searchParams.get("search") ??
    request.nextUrl.searchParams.get("q") ??
    ""
  )
    .trim()
    .slice(0, 100);

  const where: Prisma.MatkulWhereInput = search
    ? {
        OR: [
          { kode: { contains: search, mode: "insensitive" } },
          { nama: { contains: search, mode: "insensitive" } },
        ],
      }
    : {};

  try {
    const rows = await db.matkul.findMany({
      where,
      orderBy: [{ kode: "asc" }, { id: "asc" }],
      select: MATKUL_PUBLIC_SELECT,
    });

    const items = rows.map(({ _count, ...matkul }) => ({
      ...matkul,
      jumlah_kelas: _count.kelas,
    }));

    return NextResponse.json({ items });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "GET /api/tridarma/pengajaran/matkul",
      context: { action: "mengambil daftar mata kuliah" },
    });
  }
}

// Tambah matkul (PRD 5.4): hanya Kaprodi dan Staff Kaprodi / Admin. Dosen ditolak 403.
export async function POST(request: NextRequest) {
  const auth = await requireMatkulManager();
  if (!auth.ok) return auth.response;

  const jsonBody = await parseTridarmaJsonBody(request);
  if (!jsonBody.ok) return jsonBody.response;

  const parsed = parseCreateMatkulPayload(jsonBody.data);
  if (!parsed.ok) {
    return apiError.badRequest(parsed.message);
  }

  try {
    if (await isMatkulKodeTaken(parsed.data.kode)) {
      throw ApiError.conflict(PESAN_MATKUL_DUPLIKAT);
    }

    const created = await db.matkul.create({
      data: parsed.data,
      select: MATKUL_PUBLIC_SELECT,
    });

    await catatLog({
      userId: auth.session.sub,
      userNama: auth.session.name,
      modul: "7",
      aksi: "tambah",
      objek: "matkul",
      detail: `${created.kode} - ${created.nama}`,
    });

    const { _count, ...matkul } = created;
    return NextResponse.json(
      {
        message: "Mata kuliah berhasil ditambahkan.",
        data: { ...matkul, jumlah_kelas: _count.kelas },
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error, {
      logLabel: "POST /api/tridarma/pengajaran/matkul",
      context: { action: "menambah mata kuliah" },
      prisma: { P2002: PESAN_MATKUL_DUPLIKAT },
    });
  }
}
