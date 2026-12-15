import { NextResponse, type NextRequest } from "next/server";
import { ApiError, apiError, handleApiError } from "@/lib/api-error";
import { db } from "@/lib/db";
import { getSinkronPermissions } from "@/lib/rbac";
import { getSession } from "@/lib/session";
import { bisaSinkronLagiPada, klasifikasiSinkron, KANDIDAT_SELECT, type KandidatSinkron } from "@/lib/sinkron";

const NO_STORE = { "Cache-Control": "no-store" };
const SINTA_ID_PATTERN = /^\d{1,20}$/;

function bentuk(k: KandidatSinkron, sekarang: Date) {
  const kelas = klasifikasiSinkron(k.sync_status, k.last_synced_at, sekarang);
  return {
    sinta_id: k.sinta_id,
    sync_status: k.sync_status,
    last_synced_at: k.last_synced_at?.toISOString() ?? null,
    berjalan: kelas === "berjalan",
    // Menurut aturan 7 hari (PRD 5.3), bukan menurut siapa yang bertanya.
    bisa_sinkron: kelas === "boleh",
    bisa_sinkron_lagi_pada: bisaSinkronLagiPada(k.sync_status, k.last_synced_at, sekarang)?.toISOString() ?? null,
  };
}

/**
 * Status sinkron untuk polling front-end (PRD 8 langkah 6), langsung dari database.
 * - Tanpa parameter: baris dosen milik akun yang login.
 * - `?sinta_id=...` atau `?semua=true`: hanya Staff Kaprodi.
 * Hanya membaca, tidak memanggil layanan crawler.
 */
export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return apiError.unauthorized();
  }

  const izin = getSinkronPermissions(session);
  if (!izin.canSyncSelf) {
    return apiError.forbidden({ action: "melihat status sinkron" });
  }

  const params = request.nextUrl.searchParams;
  const sintaId = params.get("sinta_id")?.trim() || null;
  const semua = params.get("semua") === "true";

  if ((sintaId || semua) && !izin.canSyncAny) {
    return apiError.forbidden({ action: "melihat status dosen lain" });
  }
  if (sintaId && semua) {
    return apiError.badRequest("Pakai sinta_id atau semua, tidak keduanya.");
  }
  if (sintaId && !SINTA_ID_PATTERN.test(sintaId)) {
    return apiError.badRequest("sinta_id harus berupa angka, 1 sampai 20 digit.");
  }

  try {
    const sekarang = new Date();

    if (semua) {
      const baris = await db.dosen.findMany({
        where: { sinta_id: { not: null } },
        select: KANDIDAT_SELECT,
        orderBy: { id: "asc" },
      });
      const items = baris.map((k) => bentuk(k, sekarang));
      return NextResponse.json(
        { data: { berjalan: items.some((i) => i.berjalan), items } },
        { headers: NO_STORE },
      );
    }

    const dosen = sintaId
      ? await db.dosen.findUnique({ where: { sinta_id: sintaId }, select: KANDIDAT_SELECT })
      : await db.dosen.findUnique({ where: { user_id: session.sub }, select: KANDIDAT_SELECT });

    if (!dosen || !dosen.sinta_id) {
      throw sintaId
        ? ApiError.notFound("sinta_id belum terdaftar.")
        : ApiError.badRequest("Isi sinta_id dulu sebelum menjalankan sinkron.");
    }

    return NextResponse.json({ data: bentuk(dosen, sekarang) }, { headers: NO_STORE });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "GET Status sinkron",
      context: { action: "mengambil status sinkron" },
    });
  }
}
