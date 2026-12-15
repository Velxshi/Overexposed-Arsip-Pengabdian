import { createHash, randomBytes } from "node:crypto";
import { connection, NextResponse, type NextRequest } from "next/server";
import { apiError, handleApiError } from "@/lib/api-error";
import {
  appendSsoTxCookie,
  getSsoConfig,
  getSessionCookieOptions,
  isValidHttpUrl,
  SSO_TX_COOKIE,
  SSO_TX_MAX_AGE,
} from "@/lib/sso";

function isBackgroundFetchOrPrefetch(request: NextRequest): boolean {
  const purpose = (
    request.headers.get("sec-purpose") ??
    request.headers.get("purpose") ??
    ""
  ).toLowerCase();
  if (purpose.includes("prefetch")) return true;
  if (request.headers.get("next-router-prefetch") === "1") return true;
  if (request.headers.has("next-router-segment-prefetch")) return true;
  if (request.headers.get("rsc") === "1") return true;

  const fetchMode = request.headers.get("sec-fetch-mode")?.toLowerCase();
  if (fetchMode && fetchMode !== "navigate") return true;

  return false;
}

export async function GET(request: NextRequest) {
  await connection();

  // Jangan pernah membuat state/sso_tx baru dari request prefetch atau RSC fetch di belakang layar
  // agar tidak menimpa state OAuth navigasi utama.
  if (isBackgroundFetchOrPrefetch(request)) {
    return new NextResponse(null, {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    });
  }

  try {
    const { ssoUrl, clientId, redirectUri } = getSsoConfig();

    if (!ssoUrl || !isValidHttpUrl(ssoUrl) || !clientId || !redirectUri) {
      return apiError.internal(
        "Konfigurasi environment SSO pada server belum lengkap atau tidak valid.",
        {
          headers: { "Cache-Control": "no-store" },
          extra: {
            detail: {
              hasValidSsoUrl: Boolean(ssoUrl && isValidHttpUrl(ssoUrl)),
              hasClientId: Boolean(clientId),
              hasRedirectUri: Boolean(redirectUri),
            },
          },
        },
      );
    }

    const state = randomBytes(24).toString("base64url");
    const verifier = randomBytes(48).toString("base64url");
    const challenge = createHash("sha256").update(verifier).digest("base64url");

    const url = new URL("/api/sso/authorize", ssoUrl);
    url.search = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      state,
      code_challenge: challenge,
      code_challenge_method: "S256",
    }).toString();

    const nextTxCookie = appendSsoTxCookie(
      request.cookies.get(SSO_TX_COOKIE)?.value,
      { state, verifier },
    );

    const response = NextResponse.redirect(url);
    response.headers.set("Cache-Control", "no-store");
    response.cookies.set(
      SSO_TX_COOKIE,
      nextTxCookie,
      getSessionCookieOptions(SSO_TX_MAX_AGE),
    );

    return response;
  } catch (err) {
    return handleApiError(err, {
      logLabel: "Kesalahan pada rute /sso/login",
      fallbackMessage: "Terjadi kesalahan saat memulai proses login SSO.",
      headers: { "Cache-Control": "no-store" },
    });
  }
}
