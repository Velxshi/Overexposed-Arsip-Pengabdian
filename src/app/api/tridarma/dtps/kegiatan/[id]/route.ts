import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError } from "@/lib/api-error";
import { parsePatchKegiatanDtpsPayload } from "@/lib/dtps";
import {
  requireDtpsWriter,
  ubahKategoriDtpsKegiatan,
} from "@/lib/dtps-data";
import { parseTridarmaIdParam, parseTridarmaJsonBody } from "@/lib/tridarma";
import type { KonteksRute } from "@/lib/tridarma-baca";

export async function PATCH(request: NextRequest, { params }: KonteksRute) {
  const auth = await requireDtpsWriter();
  if (!auth.ok) return auth.response;

  const id = parseTridarmaIdParam((await params).id);
  if (id === null) {
    return apiError.badRequest({ field: "ID kegiatan" });
  }

  const jsonBody = await parseTridarmaJsonBody(request);
  if (!jsonBody.ok) return jsonBody.response;

  const parsed = parsePatchKegiatanDtpsPayload(jsonBody.data);
  if (!parsed.ok) {
    return apiError.badRequest(parsed.message);
  }

  try {
    const body = await ubahKategoriDtpsKegiatan({
      id,
      sumberPembiayaanDtps: parsed.value.sumber_pembiayaan_dtps,
      session: auth.session,
    });
    return NextResponse.json(body);
  } catch (error) {
    return handleApiError(error, {
      logLabel: "PATCH /api/tridarma/dtps/kegiatan/[id]",
      context: {
        resource: "kegiatan",
        action: "memperbarui kategori DTPS kegiatan",
      },
    });
  }
}
