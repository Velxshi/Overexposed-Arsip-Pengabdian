import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError } from "@/lib/api-error";
import { parsePatchPublikasiDtpsPayload } from "@/lib/dtps";
import {
  requireDtpsWriter,
  ubahKategoriDtpsPublikasi,
} from "@/lib/dtps-data";
import { parseTridarmaIdParam, parseTridarmaJsonBody } from "@/lib/tridarma";
import type { KonteksRute } from "@/lib/tridarma-baca";

export async function PATCH(request: NextRequest, { params }: KonteksRute) {
  const auth = await requireDtpsWriter();
  if (!auth.ok) return auth.response;

  const id = parseTridarmaIdParam((await params).id);
  if (id === null) {
    return apiError.badRequest({ field: "ID publikasi" });
  }

  const jsonBody = await parseTridarmaJsonBody(request);
  if (!jsonBody.ok) return jsonBody.response;

  const parsed = parsePatchPublikasiDtpsPayload(jsonBody.data);
  if (!parsed.ok) {
    return apiError.badRequest(parsed.message);
  }

  try {
    const body = await ubahKategoriDtpsPublikasi({
      id,
      patch: parsed.value,
      session: auth.session,
    });
    return NextResponse.json(body);
  } catch (error) {
    return handleApiError(error, {
      logLabel: "PATCH /api/tridarma/dtps/publikasi/[id]",
      context: {
        resource: "publikasi",
        action: "memperbarui kategori DTPS publikasi",
      },
    });
  }
}
