import { NextRequest, NextResponse } from "next/server";
import { ApiError, apiError, handleApiError } from "@/lib/api-error";
import { db } from "@/lib/db";
import { ARSIP_DETAIL_SELECT, canDeleteArsip, findKategoriForArsip, formatArsipDetail, isNomorArsipTaken, isNomorSuratTaken, parseArsipIdParam, parseArsipJsonBody, parsePatchArsipPayload, requireArsipManager, requireArsipViewer } from "@/lib/arsip";
import { catatLog } from "@/lib/log-aktivitas";

export async function GET(_request: NextRequest, context: RouteContext<"/api/arsip/[id]">) {
  const auth = await requireArsipViewer();
  if (!auth.ok) return auth.response;

  const { id: rawId } = await context.params;
  const id = parseArsipIdParam(rawId);
  if (id === null) {
    return apiError.badRequest({ field: "ID arsip" });
  }

  try {
    const arsip = await db.arsip.findUnique({
      where: { id },
      select: ARSIP_DETAIL_SELECT,
    });

    if (!arsip) {
      throw ApiError.notFound({ resource: "arsip" });
    }

    return NextResponse.json({ data: formatArsipDetail(arsip) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "GET Arsip",
      context: { action: "mengambil detail arsip" },
    });
  }
}

export async function PATCH(request: NextRequest, context: RouteContext<"/api/arsip/[id]">) {
  const auth = await requireArsipManager();
  if (!auth.ok) return auth.response;

  const { id: rawId } = await context.params;
  const id = parseArsipIdParam(rawId);
  if (id === null) {
    return apiError.badRequest({ field: "ID arsip" });
  }

  const jsonBody = await parseArsipJsonBody(request);
  if (!jsonBody.ok) return jsonBody.response;

  const parsed = parsePatchArsipPayload(jsonBody.data);
  if (!parsed.ok) {
    return apiError.badRequest(parsed.message);
  }

  try {
    const existing = await db.arsip.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw ApiError.notFound({ resource: "arsip" });
    }

    if (parsed.data.kategori_id !== undefined) {
      const kategori = await findKategoriForArsip(parsed.data.kategori_id);
      if (!kategori) {
        throw ApiError.badRequest("Kategori tidak ditemukan.");
      }
    }

    if (parsed.data.nomor_arsip !== undefined && (await isNomorArsipTaken(parsed.data.nomor_arsip, id))) {
      throw ApiError.conflict("Nomor arsip sudah dipakai.");
    }

    if (parsed.data.nomor_surat !== undefined && (await isNomorSuratTaken(parsed.data.nomor_surat, id))) {
      throw ApiError.conflict("Nomor surat sudah dipakai.");
    }

    // PRD 6.3: setiap perubahan isi arsip mengembalikan status_validasi ke Pending.
    const arsip = await db.arsip.update({
      where: { id },
      data: {
        ...parsed.data,
        status_validasi: "Pending",
        catatan_validasi: null,
      },
      select: ARSIP_DETAIL_SELECT,
    });

    await catatLog({
      userId: auth.session.sub,
      userNama: auth.session.name,
      modul: "4",
      aksi: "ubah",
      objek: "arsip",
      detail: `${arsip.nomor_arsip} - ${arsip.judul}`,
    });

    return NextResponse.json({
      message: "Arsip berhasil diperbarui dan status validasi dikembalikan ke Pending.",
      data: formatArsipDetail(arsip),
    });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "PATCH Arsip",
      context: { resource: "arsip", action: "memperbarui arsip" },
      prisma: {
        P2002: "Nomor arsip sudah dipakai.",
        P2003: { status: 400, message: "Kategori tidak ditemukan." },
      },
    });
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext<"/api/arsip/[id]">) {
  const auth = await requireArsipManager();
  if (!auth.ok) return auth.response;

  const { id: rawId } = await context.params;
  const id = parseArsipIdParam(rawId);
  if (id === null) {
    return apiError.badRequest({ field: "ID arsip" });
  }

  try {
    const existing = await db.arsip.findUnique({
      where: { id },
      select: {
        id: true,
        nomor_arsip: true,
        judul: true,
        tanggal_arsip: true,
        retensi_aktif_tahun: true,
        retensi_inaktif_tahun: true,
      },
    });

    if (!existing) {
      throw ApiError.notFound({ resource: "arsip" });
    }

    const deleteCheck = canDeleteArsip(existing);
    if (!deleteCheck.allowed) {
      throw ApiError.conflict(
        `Arsip tidak dapat dihapus karena status retensinya masih ${deleteCheck.retensi.status} (hanya arsip berstatus Dimusnahkan yang boleh dihapus).`,
      );
    }

    await db.arsip.delete({ where: { id } });

    await catatLog({
      userId: auth.session.sub,
      userNama: auth.session.name,
      modul: "4",
      aksi: "hapus",
      objek: "arsip",
      detail: `${existing.nomor_arsip} - ${existing.judul}`,
    });

    return NextResponse.json({
      message: "Arsip berhasil dihapus permanen.",
      data: {
        id: existing.id,
        nomor_arsip: existing.nomor_arsip,
        judul: existing.judul,
      },
    });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "DELETE Arsip",
      context: { resource: "arsip", action: "menghapus arsip" },
    });
  }
}
