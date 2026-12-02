import { describe, expect, it } from "vitest";
import { evaluateRouteRbac, getArsipPermissions, getSinkronPermissions } from "@/lib/rbac";
import { sesi } from "../helpers/fixtures";

function keputusan(path: string, peran: string | null) {
  const hasil = evaluateRouteRbac(path, "GET", peran === null ? null : sesi(peran));
  if (hasil.allowed) return "izin";
  return hasil.reason === "unauthenticated" ? "belum_login" : "dilarang";
}

describe("halaman /tridharma/dosen", () => {
  it.each([
    ["Staff_Kaprodi", "izin"],
    ["Admin", "izin"],
    ["Kaprodi", "izin"],
    ["Dosen", "dilarang"],
    ["Mahasiswa", "dilarang"],
    ["Umum", "dilarang"],
    [null, "belum_login"],
  ])("akses untuk %s: %s", (peran, harapan) => {
    expect(keputusan("/tridharma/dosen", peran)).toBe(harapan);
    expect(keputusan("/tridharma/dosen/5", peran)).toBe(harapan);
  });

  it("halaman tridarma lain tetap terbuka untuk semua, termasuk path yang mirip", () => {
    for (const path of ["/tridharma", "/tridharma/publikasi", "/tridharma/dashboard", "/tridharma/dosenlain"]) {
      expect(keputusan(path, null), path).toBe("izin");
    }
  });

  it("endpoint baca daftar dosen tetap publik (PRD 5.9)", () => {
    expect(keputusan("/api/tridarma/dosen", null)).toBe("izin");
  });

  it.each([
    ["Staff_Kaprodi", true, true],
    ["Admin", true, true],
    ["Kaprodi", true, false],
    ["Dosen", false, false],
    ["Mahasiswa", false, false],
    ["Umum", false, false],
  ])("%s: menu Dosen tampil=%s, tombol sinkron aktif=%s", (peran, menu, tombol) => {
    expect(getArsipPermissions(sesi(peran)).canViewDaftarDosen).toBe(menu);
    expect(getSinkronPermissions(sesi(peran)).canSyncAny).toBe(tombol);
  });

  it("tanpa sesi: menu disembunyikan", () => {
    expect(getArsipPermissions(null).canViewDaftarDosen).toBe(false);
  });
});
