import { NextResponse } from "next/server";
import {
  ambilRekapDtps,
  DTPS_NO_STORE,
  requireDtpsReader,
} from "@/lib/dtps-data";

export async function GET() {
  const auth = await requireDtpsReader();
  if (!auth.ok) return auth.response;

  try {
    const data = await ambilRekapDtps();
    return NextResponse.json({ data }, { headers: DTPS_NO_STORE });
  } catch (error) {
    console.error("GET /api/tridarma/dtps/rekap:", error);
    return NextResponse.json(
      { message: "Gagal mengambil rekap DTPS." },
      { status: 500 },
    );
  }
}
