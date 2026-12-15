import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError } from "@/lib/api-error";
import { listLogAktivitas, parseLogAktivitasFilters } from "@/lib/log-aktivitas-daftar";
import { getArsipPermissions } from "@/lib/rbac";
import { getSession } from "@/lib/session";

// Hanya Staff Kaprodi dan Kaprodi (PRD 6.4). proxy.ts juga membatasi rute ini.
export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return apiError.unauthorized();
  }

  if (!getArsipPermissions(session).canViewLogAktivitas) {
    return apiError.forbidden({ action: "melihat log aktivitas" });
  }

  const parsed = parseLogAktivitasFilters(request.nextUrl.searchParams);
  if (!parsed.ok) {
    return apiError.badRequest(parsed.message);
  }

  try {
    const result = await listLogAktivitas(parsed.filters);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "GET Log Aktivitas",
      context: { action: "mengambil log aktivitas" },
    });
  }
}
