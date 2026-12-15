import { NextRequest, NextResponse } from "next/server";
import { ApiError, apiError, handleApiError } from "@/lib/api-error";
import { db } from "@/lib/db";
import { catatLog } from "@/lib/log-aktivitas";
import {
  BERKAS_PENGAJARAN_PUBLIC_SELECT,
  parsePatchBerkasPengajaranPayload,
  requireDosenPengajaranWriter,
  requirePengajaranViewer,
} from "@/lib/pengajaran";
import { parseTridarmaIdParam, parseTridarmaJsonBody } from "@/lib/tridarma";
import type { KonteksRute } from "@/lib/tridarma-baca";

export async function GET(_request: NextRequest, { params }: KonteksRute) {
  const auth = await requirePengajaranViewer("detail berkas pengajaran");
  if (!auth.ok) return auth.response;

  const id = parseTridarmaIdParam((await params).id);
  if (id === null) {
    return apiError.badRequest({ field: "ID berkas pengajaran" });
  }

  try {
    const berkas = await db.berkasPengajaran.findUnique({
      where: { id },
      select: BERKAS_PENGAJARAN_PUBLIC_SELECT,
    });

    if (!berkas) {
      throw ApiError.notFound({ resource: "berkas pengajaran" });
    }

    // TODO(PRD 12 #15): Keputusan terbuka apakah Dosen boleh melihat berkas milik dosen lain.
    // Sampai dikonfirmasi, Dosen hanya boleh melihat berkas pada kelas miliknya sendiri.
    if (auth.role === "Dosen" && berkas.kelas.dosen_id !== auth.dosenId) {
      throw ApiError.forbidden({
        action: "melihat berkas pengajaran dosen lain",
      });
    }

    return NextResponse.json({ data: berkas });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "GET /api/tridarma/pengajaran/berkas_pengajaran/[id]",
      context: { action: "mengambil detail berkas pengajaran" },
    });
  }
}

export async function PATCH(request: NextRequest, { params }: KonteksRute) {
  const auth = await requireDosenPengajaranWriter("berkas pengajaran");
  if (!auth.ok) return auth.response;

  const id = parseTridarmaIdParam((await params).id);
  if (id === null) {
    return apiError.badRequest({ field: "ID berkas pengajaran" });
  }

  const jsonBody = await parseTridarmaJsonBody(request);
  if (!jsonBody.ok) return jsonBody.response;

  const parsed = parsePatchBerkasPengajaranPayload(jsonBody.data);
  if (!parsed.ok) {
    return apiError.badRequest(parsed.message);
  }

  try {
    const existing = await db.berkasPengajaran.findUnique({
      where: { id },
      select: {
        id: true,
        kelas_id: true,
        kelas: {
          select: { dosen_id: true },
        },
      },
    });

    if (!existing) {
      throw ApiError.notFound({ resource: "berkas pengajaran" });
    }

    if (existing.kelas.dosen_id !== auth.dosenId) {
      throw ApiError.forbidden({ action: "mengubah berkas pengajaran ini" });
    }

    if (
      parsed.data.kelas_id !== undefined &&
      parsed.data.kelas_id !== existing.kelas_id
    ) {
      const targetKelas = await db.kelas.findUnique({
        where: { id: parsed.data.kelas_id },
        select: { id: true, dosen_id: true },
      });
      if (!targetKelas) {
        throw ApiError.notFound({ resource: "kelas tujuan" });
      }
      if (targetKelas.dosen_id !== auth.dosenId) {
        throw ApiError.forbidden({
          action: "memindahkan berkas ke kelas dosen lain",
        });
      }
    }

    const updated = await db.berkasPengajaran.update({
      where: { id },
      data: parsed.data,
      select: BERKAS_PENGAJARAN_PUBLIC_SELECT,
    });

    await catatLog({
      userId: auth.session.sub,
      userNama: auth.session.name,
      modul: "7",
      aksi: "ubah",
      objek: "berkas_pengajaran",
      detail: `${updated.jenis} - ${updated.judul ?? updated.link}`,
    });

    return NextResponse.json({
      message: "Berkas pengajaran berhasil diperbarui.",
      data: updated,
    });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "PATCH /api/tridarma/pengajaran/berkas_pengajaran/[id]",
      context: {
        resource: "berkas pengajaran",
        action: "memperbarui berkas pengajaran",
      },
    });
  }
}

export async function DELETE(_request: NextRequest, { params }: KonteksRute) {
  const auth = await requireDosenPengajaranWriter("berkas pengajaran");
  if (!auth.ok) return auth.response;

  const id = parseTridarmaIdParam((await params).id);
  if (id === null) {
    return apiError.badRequest({ field: "ID berkas pengajaran" });
  }

  try {
    const existing = await db.berkasPengajaran.findUnique({
      where: { id },
      select: {
        id: true,
        jenis: true,
        judul: true,
        link: true,
        kelas: {
          select: { dosen_id: true },
        },
      },
    });

    if (!existing) {
      throw ApiError.notFound({ resource: "berkas pengajaran" });
    }

    if (existing.kelas.dosen_id !== auth.dosenId) {
      throw ApiError.forbidden({ action: "menghapus berkas pengajaran ini" });
    }

    await db.berkasPengajaran.delete({ where: { id } });

    await catatLog({
      userId: auth.session.sub,
      userNama: auth.session.name,
      modul: "7",
      aksi: "hapus",
      objek: "berkas_pengajaran",
      detail: `${existing.jenis} - ${existing.judul ?? existing.link}`,
    });

    return NextResponse.json({
      message: "Berkas pengajaran berhasil dihapus.",
      data: { id: existing.id },
    });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "DELETE /api/tridarma/pengajaran/berkas_pengajaran/[id]",
      context: {
        resource: "berkas pengajaran",
        action: "menghapus berkas pengajaran",
      },
    });
  }
}
