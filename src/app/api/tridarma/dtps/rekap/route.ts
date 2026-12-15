import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-error";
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
    return handleApiError(error, {
      logLabel: "GET /api/tridarma/dtps/rekap",
      context: { action: "mengambil rekap DTPS" },
    });
  }
}
