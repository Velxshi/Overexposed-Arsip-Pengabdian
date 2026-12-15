import { NextResponse } from "next/server";
import { ApiError, apiError, handleApiError } from "@/lib/api-error";
import { db } from "@/lib/db";
import { getSinkronPermissions } from "@/lib/rbac";
import { getSession } from "@/lib/session";
import { KANDIDAT_SELECT } from "@/lib/sinkron";
import { prosesSinkron } from "@/lib/sinkron-proses";

// Batas waktu fungsi di Vercel. Panggilan ke layanan crawler berhenti lebih awal (TIMEOUT_SYNC_MS),
// supaya pesanan IN_PROGRESS sempat dikembalikan bila layanan tidak menjawab.
export const maxDuration = 30;

// Sinkron diri sendiri (PRD 8.1). sinta_id diambil dari baris dosen milik sub sesi, bukan dari klien.
export async function POST() {
  const session = await getSession();
  if (!session) {
    return apiError.unauthorized();
  }

  if (!getSinkronPermissions(session).canSyncSelf) {
    return apiError.forbidden({ action: "menjalankan sinkron" });
  }

  try {
    const dosen = await db.dosen.findUnique({ where: { user_id: session.sub }, select: KANDIDAT_SELECT });
    if (!dosen || !dosen.sinta_id) {
      throw ApiError.badRequest("Isi sinta_id dulu sebelum menjalankan sinkron.");
    }

    const hasil = await prosesSinkron({
      kandidat: [dosen],
      sintaId: dosen.sinta_id,
      pemicu: { id: session.sub, nama: session.name },
    });
    if (hasil.status >= 400) {
      return apiError.fromStatus(
        hasil.status,
        typeof hasil.body.message === "string" ? hasil.body.message : undefined,
      );
    }
    return NextResponse.json(hasil.body, { status: hasil.status });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "POST Sinkron dosen",
      context: { action: "memulai sinkron" },
    });
  }
}
