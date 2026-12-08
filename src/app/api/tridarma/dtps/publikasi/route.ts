import { NextRequest, NextResponse } from "next/server";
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
    return NextResponse.json({ message: parsed.message }, { status: 400 });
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
    console.error("GET /api/tridarma/dtps/publikasi:", error);
    return NextResponse.json(
      { message: "Gagal mengambil data publikasi DTPS." },
      { status: 500 },
    );
  }
}
