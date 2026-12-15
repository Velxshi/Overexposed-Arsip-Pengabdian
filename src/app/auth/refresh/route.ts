import { NextResponse, type NextRequest } from "next/server";
import { apiError, handleApiError } from "@/lib/api-error";
import { cariDosenIdSesi } from "@/lib/dosen-sesi";
import {
  decryptRefreshToken,
  encryptRefreshToken,
  getRefreshCookieOptions,
  getSessionCookieOptions,
  getSessionSecretKey,
  refreshWithSsoSingleFlight,
  signLocalSession,
  SSO_REFRESH_COOKIE,
  SSO_SESSION_COOKIE,
} from "@/lib/sso";

export async function POST(request: NextRequest) {
  try {
    getSessionSecretKey();
  } catch {
    return apiError.internal(
      "Konfigurasi SESSION_SECRET pada server belum diatur.",
    );
  }

  const encryptedRefresh = request.cookies.get(SSO_REFRESH_COOKIE)?.value;
  if (!encryptedRefresh) {
    return apiError.unauthorized("Sesi tidak dapat diperbarui.");
  }

  const refreshToken = await decryptRefreshToken(encryptedRefresh);
  if (!refreshToken) {
    const errRes = apiError.unauthorized("Refresh token tidak valid.");
    errRes.cookies.delete(SSO_SESSION_COOKIE);
    errRes.cookies.delete(SSO_REFRESH_COOKIE);
    return errRes;
  }

  const result = await refreshWithSsoSingleFlight(refreshToken);

  if (!result.ok) {
    if (result.reason === "revoked") {
      const errRes = apiError.unauthorized("Refresh token tidak berlaku.");
      errRes.cookies.delete(SSO_SESSION_COOKIE);
      errRes.cookies.delete(SSO_REFRESH_COOKIE);
      return errRes;
    }

    return apiError.badGateway("Layanan SSO sedang tidak tersedia.");
  }

  try {
    const { payload, refreshToken: nextRefreshToken } = result;

    const dosenId = await cariDosenIdSesi(String(payload.sub), payload.role);

    const expTime = payload.exp ?? Math.floor(Date.now() / 1000) + 900;
    const newSession = await signLocalSession(
      {
        sub: payload.sub,
        dosen_id: dosenId,
        name: payload.name,
        email: payload.email,
        nip: payload.nip ?? null,
        role: payload.role,
      },
      expTime
    );

    const encryptedNextRefresh = await encryptRefreshToken(nextRefreshToken);
    const response = NextResponse.json({ message: "Sesi diperbarui" });

    response.cookies.set(
      SSO_SESSION_COOKIE,
      newSession,
      getSessionCookieOptions()
    );
    response.cookies.set(
      SSO_REFRESH_COOKIE,
      encryptedNextRefresh,
      getRefreshCookieOptions()
    );

    return response;
  } catch (err) {
    return handleApiError(err, {
      logLabel: "Kesalahan saat memperbarui sesi",
      context: { action: "memperbarui sesi" },
    });
  }
}
