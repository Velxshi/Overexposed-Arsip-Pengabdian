import { NextRequest, NextResponse } from "next/server";
import { ApiError, apiError, handleApiError } from "@/lib/api-error";
import { db } from "@/lib/db";
import { ARSIP_DETAIL_SELECT, formatArsipDetail, parseArsipIdParam, parseArsipJsonBody, parseValidasiArsipPayload, requireArsipValidator } from "@/lib/arsip";
import { catatLog } from "@/lib/log-aktivitas";

export async function PATCH(request: NextRequest, context: RouteContext<"/api/arsip/[id]/validasi">) {
  const auth = await requireArsipValidator();
  if (!auth.ok) return auth.response;

  const { id: rawId } = await context.params;
  const id = parseArsipIdParam(rawId);
  if (id === null) {
    return apiError.badRequest({ field: "ID arsip" });
  }

  const jsonBody = await parseArsipJsonBody(request);
  if (!jsonBody.ok) return jsonBody.response;

  const parsed = parseValidasiArsipPayload(jsonBody.data);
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

    const arsip = await db.arsip.update({
      where: { id },
      data: {
        status_validasi: parsed.data.status_validasi,
        catatan_validasi: parsed.data.catatan_validasi,
      },
      select: ARSIP_DETAIL_SELECT,
    });

    await catatLog({
      userId: auth.session.sub,
      userNama: auth.session.name,
      modul: "4",
      aksi: "validasi",
      objek: "arsip",
      detail: `${arsip.nomor_arsip} - ${arsip.judul} (${arsip.status_validasi})`,
    });

    return NextResponse.json({
      message:
        arsip.status_validasi === "Diterima"
          ? "Arsip berhasil divalidasi (Diterima)."
          : "Arsip berhasil divalidasi (Ditolak).",
      data: formatArsipDetail(arsip),
    });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "PATCH Validasi Arsip",
      context: { resource: "arsip", action: "memvalidasi arsip" },
    });
  }
}
