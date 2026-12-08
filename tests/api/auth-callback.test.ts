import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  recordAuthLog: vi.fn(),
}));

vi.mock("@/lib/auth-log", () => ({
  recordAuthLog: mocks.recordAuthLog,
}));

import { GET } from "@/app/auth/callback/route";
import { appendSsoTxCookie, SSO_TX_COOKIE } from "@/lib/sso";

beforeEach(() => {
  vi.resetAllMocks();
});

describe("GET /auth/callback saat SSO menolak role", () => {
  it("mencatat login_gagal, membersihkan cookie sso_tx, dan mengarahkan ke /akses-ditolak?sumber=sso", async () => {
    const cookieVal = appendSsoTxCookie(undefined, {
      state: "state-valid-123",
      verifier: "verifier-valid-123",
    });

    const req = new NextRequest(
      "http://localhost:3000/auth/callback?error=access_denied&error_description=Role+Anda+tidak+diizinkan+mengakses+modul+ini.&state=state-valid-123",
      {
        headers: {
          cookie: `${SSO_TX_COOKIE}=${cookieVal}`,
        },
      },
    );

    const res = await GET(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/akses-ditolak?sumber=sso",
    );
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(mocks.recordAuthLog).toHaveBeenCalledWith({
      aksi: "login_gagal",
      detail:
        "SSO menolak callback (access_denied): Role Anda tidak diizinkan mengakses modul ini.",
    });
  });
});
