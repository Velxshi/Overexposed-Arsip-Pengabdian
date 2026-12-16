import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  recordAuthLog: vi.fn(),
}));

vi.mock("@/lib/auth-log", () => ({
  recordAuthLog: mocks.recordAuthLog,
}));

import { GET } from "@/app/auth/callback/route";
import {
  appendSsoTxCookie,
  signLocalSession,
  SSO_SESSION_COOKIE,
  SSO_TX_COOKIE,
} from "@/lib/sso";

beforeEach(() => {
  vi.resetAllMocks();
  process.env.SESSION_SECRET = "rahasia-pengujian-session-32-karakter-minimum";
});

describe("GET /auth/callback saat sso_tx hilang atau kedaluwarsa", () => {
  it("mengarahkan ke /login?alasan=sesi_login_kedaluwarsa bila belum ada sesi aktif", async () => {
    const req = new NextRequest(
      "http://localhost:3000/auth/callback?code=abc&state=kadaluarsa",
    );

    const res = await GET(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/login?alasan=sesi_login_kedaluwarsa",
    );
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(mocks.recordAuthLog).toHaveBeenCalledWith(
      expect.objectContaining({ aksi: "login_gagal" }),
    );
  });

  it("mengarahkan langsung ke beranda / bila sesi lokal sudah aktif (tab callback di-reload)", async () => {
    const exp = Math.floor(Date.now() / 1000) + 900;
    const sessionJwt = await signLocalSession(
      {
        sub: "user-1",
        dosen_id: 1,
        name: "Bintang",
        email: "bintang@upi.edu",
        nip: null,
        role: "Staff_Kaprodi",
      },
      exp,
    );

    const req = new NextRequest(
      "http://localhost:3000/auth/callback?code=lama&state=lama",
      {
        headers: {
          cookie: `${SSO_SESSION_COOKIE}=${sessionJwt}`,
        },
      },
    );

    const res = await GET(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(mocks.recordAuthLog).not.toHaveBeenCalled();
  });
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
