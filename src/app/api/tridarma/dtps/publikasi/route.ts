import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError } from "@/lib/api-error";
import { parseDtpsPublikasiFilters } from "@/lib/dtps";
import {
  daftarDtpsPublikasi,
  DTPS_NO_STORE,
  requireDtpsReader,
} from "@/lib/dtps-data";
import { buatPagination } from "@/lib/tridarma-baca";

export async function GET(request: NextRequest) {
  const auth = await requireDtpsReader();
  if (!auth.ok) return auth.response;

  const parsed = parseDtpsPublikasiFilters(request.nextUrl.searchParams);
  if (!parsed.ok) {
    return apiError.badRequest(parsed.message);
  }

  try {
    const { items, total } = await daftarDtpsPublikasi(
      parsed.value,
      auth.canManageDtps,
    );
    return NextResponse.json(
      { items, pagination: buatPagination(parsed.value, total) },
      { headers: DTPS_NO_STORE },
    );
  } catch (error) {
    return handleApiError(error, {
      logLabel: "GET /api/tridarma/dtps/publikasi",
      context: { action: "mengambil data publikasi DTPS" },
    });
  }
}
