import { NextResponse, type NextRequest } from "next/server";
import {
  ApiError,
  apiError,
  handleApiError,
  parseApiJsonBody,
} from "@/lib/api-error";
import { db } from "@/lib/db";
import { peranPunyaDosen } from "@/lib/dosen-sesi";
import { normalizeRole } from "@/lib/rbac";
import { getSession } from "@/lib/session";
import { SINTA_ID_PATTERN, simpanSintaId } from "@/lib/sinta-id";
import { getSessionCookieOptions, signLocalSession, SSO_SESSION_COOKIE } from "@/lib/sso";

const NO_STORE = { "Cache-Control": "no-store" };

/** Profil Saya (PRD 6.5): data sesi SSO ditambah `sinta_id` dari tabel `dosen`. */
export async function GET() {
  const session = await getSession();
  if (!session) {
    return apiError.unauthorized(undefined, { headers: NO_STORE });
  }

  try {
    // Dicari lewat sub, bukan dosen_id di sesi, yang bisa tertinggal setelah sinta_id diisi.
    const dosen = peranPunyaDosen(session.role)
      ? await db.dosen.findUnique({ where: { user_id: session.sub }, select: { sinta_id: true } })
      : null;

    return NextResponse.json(
      {
        data: {
          sub: session.sub,
          nama: session.name,
          email: session.email,
          nip: session.nip,
          role: normalizeRole(session.role),
          sinta_id: dosen?.sinta_id ?? null,
        },
      },
      { headers: NO_STORE },
    );
  } catch (error) {
    return handleApiError(error, {
      logLabel: "GET /api/profil",
      context: { action: "mengambil data profil" },
      headers: NO_STORE,
    });
  }
}

/** Menambah atau mengganti `sinta_id` milik akun yang login (PRD 5.1). Tidak ada cara mengubah milik orang lain. */
export async function PUT(request: NextRequest) {
  const session = await getSession();
  if (!session) return apiError.unauthorized(undefined, { headers: NO_STORE });
  if (!peranPunyaDosen(session.role)) {
    return apiError.forbidden("Peran Anda tidak memakai data dosen.", {
      headers: NO_STORE,
    });
  }

  const parsedBody = await parseApiJsonBody(request, {
    message: "Body harus berupa JSON.",
    headers: NO_STORE,
  });
  if (!parsedBody.ok) return parsedBody.response;

  const body = parsedBody.data as { sinta_id?: unknown } | null;
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return apiError.badRequest("Body harus berupa JSON.", { headers: NO_STORE });
  }

  const sintaId = typeof body.sinta_id === "string" ? body.sinta_id.trim() : "";
  if (!SINTA_ID_PATTERN.test(sintaId)) {
    return apiError.badRequest("sinta_id harus berupa angka, 1 sampai 20 digit.", {
      headers: NO_STORE,
    });
  }

  try {
    const hasil = await simpanSintaId(session, sintaId);
    if (!hasil.ok) {
      throw ApiError.fromStatus(hasil.status, hasil.message);
    }

    // Cookie sesi ditulis ulang supaya dosen_id langsung terbaca tanpa login ulang.
    const berakhir = session.exp ?? Math.floor(Date.now() / 1000) + 900;
    const token = await signLocalSession(
      {
        sub: session.sub,
        dosen_id: hasil.dosenId,
        name: session.name,
        email: session.email,
        nip: session.nip,
        role: session.role,
      },
      berakhir,
    );

    const response = NextResponse.json(
      {
        message: hasil.message,
        data: { dosen_id: hasil.dosenId, sinta_id: hasil.sintaId, diganti: hasil.diganti },
      },
      { status: hasil.status, headers: NO_STORE },
    );
    response.cookies.set(SSO_SESSION_COOKIE, token, getSessionCookieOptions());
    return response;
  } catch (error) {
    return handleApiError(error, {
      logLabel: "PUT /api/profil",
      context: { action: "menyimpan SINTA ID" },
      headers: NO_STORE,
    });
  }
}
