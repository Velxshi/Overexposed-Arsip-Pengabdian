import { NextResponse, type NextRequest } from "next/server";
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
    return NextResponse.json(
      { message: "Silakan login terlebih dahulu." },
      { status: 401, headers: NO_STORE },
    );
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
    console.error("GET /api/profil:", error);
    return NextResponse.json(
      { message: "Gagal mengambil data profil." },
      { status: 500, headers: NO_STORE },
    );
  }
}

function galat(message: string, status: number) {
  return NextResponse.json({ message }, { status, headers: NO_STORE });
}

/** Menambah atau mengganti `sinta_id` milik akun yang login (PRD 5.1). Tidak ada cara mengubah milik orang lain. */
export async function PUT(request: NextRequest) {
  const session = await getSession();
  if (!session) return galat("Silakan login terlebih dahulu.", 401);
  if (!peranPunyaDosen(session.role)) return galat("Peran Anda tidak memakai data dosen.", 403);

  const body = (await request.json().catch(() => null)) as { sinta_id?: unknown } | null;
  if (typeof body !== "object" || body === null) return galat("Body harus berupa JSON.", 400);

  const sintaId = typeof body.sinta_id === "string" ? body.sinta_id.trim() : "";
  if (!SINTA_ID_PATTERN.test(sintaId)) {
    return galat("sinta_id harus berupa angka, 1 sampai 20 digit.", 400);
  }

  try {
    const hasil = await simpanSintaId(session, sintaId);
    if (!hasil.ok) return galat(hasil.message, hasil.status);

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
    console.error("PUT /api/profil:", error);
    return galat("Gagal menyimpan SINTA ID.", 500);
  }
}
