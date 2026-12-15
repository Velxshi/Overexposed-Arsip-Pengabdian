import { NextRequest, NextResponse } from "next/server";
import { ApiError, apiError, handleApiError } from "@/lib/api-error";
import { db } from "@/lib/db";
import { isKategoriKodeTaken, KATEGORI_PUBLIC_SELECT, parseKategoriIdParam, parseKategoriJsonBody, parsePatchKategoriPayload, requireKategoriManager } from "@/lib/kategori";
import { catatLog } from "@/lib/log-aktivitas";

export async function PATCH(request: NextRequest, context: RouteContext<"/api/arsip/kategori/[id]">) {
  const auth = await requireKategoriManager();
  if (!auth.ok) return auth.response;

  const { id: rawId } = await context.params;
  const id = parseKategoriIdParam(rawId);
  if (id === null) {
    return apiError.badRequest({ field: "ID kategori" });
  }

  const jsonBody = await parseKategoriJsonBody(request);
  if (!jsonBody.ok) return jsonBody.response;

  const parsed = parsePatchKategoriPayload(jsonBody.data);
  if (!parsed.ok) {
    return apiError.badRequest(parsed.message);
  }

  try {
    const existing = await db.kategori.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw ApiError.notFound({ resource: "kategori" });
    }

    if (parsed.data.kode && (await isKategoriKodeTaken(parsed.data.kode, id))) {
      throw ApiError.conflict("Kode kategori sudah dipakai.");
    }

    const kategori = await db.kategori.update({
      where: { id },
      data: parsed.data,
      select: KATEGORI_PUBLIC_SELECT,
    });

    await catatLog({
      userId: auth.session.sub,
      userNama: auth.session.name,
      modul: "4",
      aksi: "ubah",
      objek: "kategori",
      detail: `${kategori.kode} - ${kategori.nama}`,
    });

    return NextResponse.json({ message: "Kategori berhasil diperbarui.", data: kategori });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "PATCH Kategori",
      context: { resource: "kategori", action: "memperbarui kategori" },
      prisma: { P2002: "Kode kategori sudah dipakai." },
    });
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext<"/api/arsip/kategori/[id]">) {
  const auth = await requireKategoriManager();
  if (!auth.ok) return auth.response;

  const { id: rawId } = await context.params;
  const id = parseKategoriIdParam(rawId);
  if (id === null) {
    return apiError.badRequest({ field: "ID kategori" });
  }

  try {
    const existing = await db.kategori.findUnique({
      where: { id },
      select: {
        id: true,
        kode: true,
        nama: true,
        _count: { select: { arsip: true } },
      },
    });

    if (!existing) {
      throw ApiError.notFound({ resource: "kategori" });
    }

    if (existing._count.arsip > 0) {
      throw ApiError.conflict("Kategori tidak dapat dihapus karena masih digunakan oleh arsip.");
    }

    await db.kategori.delete({ where: { id } });
    await catatLog({
      userId: auth.session.sub,
      userNama: auth.session.name,
      modul: "4",
      aksi: "hapus",
      objek: "kategori",
      detail: `${existing.kode} - ${existing.nama}`,
    });

    return NextResponse.json({
      message: "Kategori berhasil dihapus.",
      data: { id: existing.id, kode: existing.kode, nama: existing.nama },
    });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "DELETE Kategori",
      context: { resource: "kategori", action: "menghapus kategori" },
      prisma: {
        P2003: "Kategori tidak dapat dihapus karena masih digunakan oleh arsip.",
      },
    });
  }
}
