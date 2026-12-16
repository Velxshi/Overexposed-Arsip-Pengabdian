import { NextRequest } from "next/server";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { appendSsoTxCookie, consumeSsoTxCookie } from "@/lib/sso";

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return {
    ...actual,
    connection: vi.fn().mockResolvedValue(undefined),
  };
});

import { GET as getSsoLogin } from "@/app/sso/login/route";

describe("sso_tx multi-transaksi (anti State tidak cocok)", () => {
  it("mendukung klik ganda / dua tab tanpa saling menimpa state sebelumnya", () => {
    const now = 1_700_000_000_000;
    const c1 = appendSsoTxCookie(
      undefined,
      { state: "state-tab-1", verifier: "ver-1" },
      now,
    );
    const c2 = appendSsoTxCookie(
      c1,
      { state: "state-tab-2", verifier: "ver-2" },
      now + 500,
    );

    const hasilTab1 = consumeSsoTxCookie(c2, "state-tab-1", now + 1_000);
    expect(hasilTab1).toEqual({
      status: "matched",
      verifier: "ver-1",
      remainingCookie: expect.any(String),
    });

    if (hasilTab1.status === "matched") {
      const hasilTab2 = consumeSsoTxCookie(
        hasilTab1.remainingCookie ?? undefined,
        "state-tab-2",
        now + 2_000,
      );
      expect(hasilTab2).toEqual({
        status: "matched",
        verifier: "ver-2",
        remainingCookie: null,
      });
    }
  });

  it("tetap kompatibel dengan format objek tunggal lama { state, verifier }", () => {
    const legacy = JSON.stringify({ state: "lama-1", verifier: "pkce-lama" });
    expect(consumeSsoTxCookie(legacy, "lama-1")).toEqual({
      status: "matched",
      verifier: "pkce-lama",
      remainingCookie: null,
    });
  });

  it("membedakan missing, corrupt, dan mismatch dengan tepat", () => {
    expect(consumeSsoTxCookie(undefined, "abc")).toEqual({ status: "missing" });
    expect(consumeSsoTxCookie("{}", "abc")).toEqual({ status: "missing" });
    expect(consumeSsoTxCookie("{rusak", "abc")).toEqual({ status: "corrupt" });
    const valid = appendSsoTxCookie(undefined, {
      state: "benar",
      verifier: "v",
    });
    expect(consumeSsoTxCookie(valid, "salah")).toEqual({ status: "mismatch" });
  });

  it("mempertahankan transaksi hingga 30 menit dan membuang yang sudah lewat 30 menit", () => {
    const t0 = 1_700_000_000_000;
    const c = appendSsoTxCookie(undefined, { state: "lama", verifier: "v" }, t0);
    expect(consumeSsoTxCookie(c, "lama", t0 + 29 * 60 * 1000)).toEqual({
      status: "matched",
      verifier: "v",
      remainingCookie: null,
    });
    expect(consumeSsoTxCookie(c, "lama", t0 + 31 * 60 * 1000)).toEqual({
      status: "missing",
    });
  });
});

describe("GET /sso/login menolak prefetch & RSC fetch di belakang layar", () => {
  beforeAll(() => {
    process.env.SSO_URL = "https://sso.example.edu";
    process.env.SSO_CLIENT_ID = "modul-4-7";
    process.env.SSO_REDIRECT_URI = "http://localhost:3000/auth/callback";
  });

  it("mengembalikan 401 tanpa menulis cookie sso_tx bila dipanggil dari RSC / prefetch", async () => {
    const rscReq = new NextRequest("http://localhost:3000/sso/login", {
      headers: { rsc: "1" },
    });
    const rscRes = await getSsoLogin(rscReq);
    expect(rscRes.status).toBe(401);
    expect(rscRes.cookies.get("sso_tx")).toBeUndefined();

    const corsReq = new NextRequest("http://localhost:3000/sso/login", {
      headers: { "sec-fetch-mode": "cors" },
    });
    const corsRes = await getSsoLogin(corsReq);
    expect(corsRes.status).toBe(401);
    expect(corsRes.cookies.get("sso_tx")).toBeUndefined();
  });

  it("menulis cookie sso_tx dan redirect ke authorize untuk navigasi dokumen normal", async () => {
    const navReq = new NextRequest("http://localhost:3000/sso/login", {
      headers: { "sec-fetch-mode": "navigate" },
    });
    const res = await getSsoLogin(navReq);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain(
      "https://sso.example.edu/api/sso/authorize",
    );
    expect(res.cookies.get("sso_tx")?.value).toBeTruthy();
  });
});
