import { beforeEach, describe, expect, it, vi } from "vitest";
import { jsonRequest, sesi, USER_ID } from "../helpers/fixtures";

const mocks = vi.hoisted(() => {
  const tabel = () => ({
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    updateMany: vi.fn(),
    deleteMany: vi.fn(),
  });
  return {
    getSession: vi.fn(),
    catatLog: vi.fn(),
    signLocalSession: vi.fn(),
    db: {
      dosen: tabel(),
      sintaSkor: tabel(),
      sintaMetrik: tabel(),
      publikasi: tabel(),
      publikasiDosen: tabel(),
      kegiatan: tabel(),
      kegiatanAnggota: tabel(),
      iprs: tabel(),
      iprsDosen: tabel(),
      buku: tabel(),
      bukuDosen: tabel(),
      $transaction: vi.fn(),
    },
  };
});

vi.mock("@/lib/session", () => ({ getSession: mocks.getSession }));
vi.mock("@/lib/db", () => ({ db: mocks.db }));
vi.mock("@/lib/log-aktivitas", () => ({ catatLog: mocks.catatLog }));
vi.mock("@/lib/sso", () => ({
  signLocalSession: mocks.signLocalSession,
  getSessionCookieOptions: () => ({ httpOnly: true, path: "/" }),
  SSO_SESSION_COOKIE: "app_session",
}));

import { Prisma } from "@/generated/prisma/client";
import { GET, PUT } from "@/app/api/profil/route";
import { evaluateRouteRbac, getProfilPermissions } from "@/lib/rbac";

const profil = (role: string, sintaId: string | null) => ({
  data: {
    sub: USER_ID,
    nama: "Pengguna Uji",
    email: "uji@upi.edu",
    nip: null,
    role,
    sinta_id: sintaId,
  },
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("GET /api/profil", () => {
  it("Dosen dengan baris dosen: sinta_id terisi, dicari lewat sub", async () => {
    mocks.getSession.mockResolvedValue(sesi("Dosen"));
    mocks.db.dosen.findUnique.mockResolvedValue({ sinta_id: "6681751" });

    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual(profil("Dosen", "6681751"));
    expect(mocks.db.dosen.findUnique).toHaveBeenCalledWith({
      where: { user_id: USER_ID },
      select: { sinta_id: true },
    });
  });

  it("Staff Kaprodi tanpa baris dosen: sinta_id kosong", async () => {
    mocks.getSession.mockResolvedValue(sesi("Staff_Kaprodi"));
    mocks.db.dosen.findUnique.mockResolvedValue(null);

    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(profil("Staff_Kaprodi", null));
  });

  it("Mahasiswa: sinta_id kosong tanpa membaca tabel dosen", async () => {
    mocks.getSession.mockResolvedValue(sesi("Mahasiswa"));

    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(profil("Mahasiswa", null));
    expect(mocks.db.dosen.findUnique).not.toHaveBeenCalled();
  });

  it("401 tanpa sesi", async () => {
    mocks.getSession.mockResolvedValue(null);

    const res = await GET();
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ message: "Silakan login terlebih dahulu." });
    expect(mocks.db.dosen.findUnique).not.toHaveBeenCalled();
  });

  it("500 bila database gagal, tanpa membocorkan galat", async () => {
    mocks.getSession.mockResolvedValue(sesi("Dosen"));
    mocks.db.dosen.findUnique.mockRejectedValue(new Error("koneksi putus"));

    const res = await GET();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ message: "Gagal mengambil data profil." });
  });
});

describe("hak akses /api/profil di proxy", () => {
  it.each(["Dosen", "Kaprodi", "Staff_Kaprodi", "Admin", "Mahasiswa"])("%s diizinkan", (role) => {
    expect(evaluateRouteRbac("/api/profil", "GET", sesi(role)).allowed).toBe(true);
  });

  it("tanpa login ditolak", () => {
    const hasil = evaluateRouteRbac("/api/profil", "GET", null);
    expect(hasil.allowed).toBe(false);
    expect(hasil.allowed ? null : hasil.reason).toBe("unauthenticated");
  });
});

describe("hak akses halaman /profil", () => {
  it.each(["Dosen", "Kaprodi", "Staff_Kaprodi", "Admin", "Mahasiswa"])(
    "halaman /profil diizinkan untuk %s",
    (role) => {
      expect(evaluateRouteRbac("/profil", "GET", sesi(role)).allowed).toBe(true);
    },
  );

  it("halaman /profil tanpa login ditolak sebagai unauthenticated", () => {
    const hasil = evaluateRouteRbac("/profil", "GET", null);
    expect(hasil.allowed).toBe(false);
    expect(hasil.allowed ? null : hasil.reason).toBe("unauthenticated");
  });

  it.each([
    ["Dosen", true, true],
    ["Kaprodi", true, true],
    ["Staff_Kaprodi", true, false],
    ["Admin", true, false],
    ["Mahasiswa", true, false],
  ])(
    "getProfilPermissions(%s): canViewProfil=%s, canEditSintaId=%s",
    (role, canView, canEdit) => {
      const perms = getProfilPermissions(sesi(role));
      expect(perms.canViewProfil).toBe(canView);
      expect(perms.canEditSintaId).toBe(canEdit);
    },
  );

  it("getProfilPermissions(null): tidak bisa lihat maupun edit", () => {
    const perms = getProfilPermissions(null);
    expect(perms.canViewProfil).toBe(false);
    expect(perms.canEditSintaId).toBe(false);
  });
});

const URL_PROFIL = "http://localhost/api/profil";
const put = (body: unknown) => PUT(jsonRequest(URL_PROFIL, "PUT", body));

/** Baris dosen milik sendiri dicari lewat user_id, pemilik lain lewat sinta_id. */
function barisDosen(milikSendiri: { id: number; sinta_id: string } | null, pemilikLain: { id: number } | null = null) {
  mocks.db.dosen.findUnique.mockImplementation(async ({ where }: { where: { user_id?: string } }) =>
    where.user_id ? milikSendiri : pemilikLain,
  );
}

describe("PUT /api/profil", () => {
  beforeEach(() => {
    mocks.getSession.mockResolvedValue(sesi("Dosen"));
    mocks.signLocalSession.mockResolvedValue("token-baru");
    mocks.db.$transaction.mockImplementation(async (fn: (tx: typeof mocks.db) => Promise<unknown>) => fn(mocks.db));
    for (const nama of ["publikasiDosen", "kegiatanAnggota", "iprsDosen", "bukuDosen"] as const) {
      mocks.db[nama].findMany.mockResolvedValue([]);
    }
    for (const nama of ["publikasi", "kegiatan", "iprs", "buku"] as const) {
      mocks.db[nama].deleteMany.mockResolvedValue({ count: 0 });
    }
    mocks.db.dosen.updateMany.mockResolvedValue({ count: 1 });
  });

  it("belum punya baris dosen: dibuat, 201, cookie sesi memuat dosen_id, tidak ada yang dihapus", async () => {
    barisDosen(null);
    mocks.db.dosen.create.mockResolvedValue({ id: 5 });

    const res = await put({ sinta_id: " 6681751 " });
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({
      message: "SINTA ID tersimpan. Data SINTA belum diambil, tekan tombol sinkron untuk mengisinya.",
      data: { dosen_id: 5, sinta_id: "6681751", diganti: false },
    });
    expect(mocks.db.dosen.create).toHaveBeenCalledWith({
      data: { user_id: USER_ID, sinta_id: "6681751" },
      select: { id: true },
    });
    expect(mocks.signLocalSession.mock.calls[0][0].dosen_id).toBe(5);
    expect(res.headers.get("set-cookie")).toContain("app_session=token-baru");
    expect(mocks.db.$transaction).not.toHaveBeenCalled();
  });

  it("sinta_id sama: 200 tanpa menghapus apa pun", async () => {
    barisDosen({ id: 5, sinta_id: "6681751" });

    const res = await put({ sinta_id: "6681751" });
    expect(res.status).toBe(200);
    expect((await res.json()).message).toBe("SINTA ID tidak berubah.");
    expect(mocks.db.$transaction).not.toHaveBeenCalled();
    expect(mocks.db.dosen.create).not.toHaveBeenCalled();
  });

  it("diganti: hasil crawl dikosongkan, tautan SINTA dilepas, data tanpa tautan dihapus, dicatat di log", async () => {
    barisDosen({ id: 5, sinta_id: "111" });
    mocks.db.publikasiDosen.findMany.mockResolvedValue([{ publikasi_id: 1 }, { publikasi_id: 2 }]);
    mocks.db.iprsDosen.findMany.mockResolvedValue([{ iprs_id: 3 }]);
    mocks.db.bukuDosen.findMany.mockResolvedValue([{ buku_id: 4 }]);
    mocks.db.kegiatanAnggota.findMany.mockResolvedValue([{ kegiatan_id: 9 }]);
    mocks.db.publikasi.deleteMany.mockResolvedValue({ count: 2 });

    const res = await put({ sinta_id: "222" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      message: "Data SINTA lama sudah dihapus. Silakan tarik data SINTA ulang.",
      data: { dosen_id: 5, sinta_id: "222", diganti: true },
    });

    expect(mocks.db.dosen.updateMany.mock.calls[0][0].data).toEqual({
      sinta_id: "222",
      nama: null,
      nama_normal: null,
      afiliasi: null,
      departemen: null,
      sync_status: null,
      last_synced_at: null,
    });
    expect(mocks.db.sintaSkor.deleteMany).toHaveBeenCalledWith({ where: { dosen_id: 5 } });
    expect(mocks.db.sintaMetrik.deleteMany).toHaveBeenCalledWith({ where: { dosen_id: 5 } });

    expect(mocks.db.publikasiDosen.deleteMany).toHaveBeenCalledWith({
      where: { dosen_id: 5, source: { not: "manual" } },
    });
    expect(mocks.db.publikasi.deleteMany).toHaveBeenCalledWith({
      where: { id: { in: [1, 2] }, publikasi_dosen: { none: {} } },
    });
    expect(mocks.db.iprsDosen.deleteMany).toHaveBeenCalledWith({
      where: { dosen_id: 5, iprs: { sumber: "sinta" } },
    });
    expect(mocks.db.iprs.deleteMany).toHaveBeenCalledWith({ where: { id: { in: [3] }, iprs_dosen: { none: {} } } });
    expect(mocks.db.bukuDosen.deleteMany).toHaveBeenCalledWith({
      where: { dosen_id: 5, buku: { sumber: "sinta" } },
    });
    expect(mocks.db.buku.deleteMany).toHaveBeenCalledWith({ where: { id: { in: [4] }, buku_dosen: { none: {} } } });
    // nama anggota kegiatan tidak dihapus
    expect(mocks.db.kegiatanAnggota.updateMany).toHaveBeenCalledWith({
      where: { dosen_id: 5, kegiatan: { sumber: "sinta" } },
      data: { dosen_id: null },
    });
    expect(mocks.db.kegiatanAnggota.deleteMany).not.toHaveBeenCalled();
    expect(mocks.db.kegiatan.deleteMany).toHaveBeenCalledWith({
      where: { id: { in: [9] }, anggota: { none: { dosen_id: { not: null } } } },
    });

    expect(mocks.catatLog).toHaveBeenCalledWith(
      expect.objectContaining({ modul: "7", aksi: "ubah", objek: "dosen" }),
    );
    expect(mocks.catatLog.mock.calls[0][0].detail).toContain("sinta_id 111 diganti menjadi 222");
    expect(mocks.catatLog.mock.calls[0][0].detail).toContain("2 publikasi");
  });

  it("sedang disinkron: 409, tidak ada yang dihapus", async () => {
    barisDosen({ id: 5, sinta_id: "111" });
    mocks.db.dosen.updateMany.mockResolvedValue({ count: 0 });

    const res = await put({ sinta_id: "222" });
    expect(res.status).toBe(409);
    expect((await res.json()).message).toContain("Sinkron sedang berjalan");
    expect(mocks.db.publikasiDosen.deleteMany).not.toHaveBeenCalled();
    expect(mocks.db.sintaSkor.deleteMany).not.toHaveBeenCalled();
    expect(mocks.catatLog).not.toHaveBeenCalled();
  });

  it("dipakai akun lain: 409 tanpa perubahan", async () => {
    barisDosen({ id: 5, sinta_id: "111" }, { id: 8 });

    const res = await put({ sinta_id: "222" });
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ message: "SINTA ID ini sudah dipakai akun lain." });
    expect(mocks.db.$transaction).not.toHaveBeenCalled();
  });

  it("bentrok bersamaan (P2002): 409, galat lain: 500", async () => {
    barisDosen(null);
    mocks.db.dosen.create.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError("uji", { code: "P2002", clientVersion: "uji" }),
    );
    expect((await put({ sinta_id: "222" })).status).toBe(409);
    mocks.db.dosen.create.mockRejectedValueOnce(new Error("koneksi putus"));
    expect((await put({ sinta_id: "222" })).status).toBe(500);
  });

  it.each([[{}], [{ sinta_id: "" }], [{ sinta_id: "12a" }], [{ sinta_id: 123 }], ["bukan json"]])(
    "400 untuk body %j",
    async (body) => {
      expect((await put(body)).status).toBe(400);
      expect(mocks.db.dosen.findUnique).not.toHaveBeenCalled();
    },
  );

  it("401 tanpa sesi dan 403 untuk Mahasiswa", async () => {
    mocks.getSession.mockResolvedValue(null);
    expect((await put({ sinta_id: "1" })).status).toBe(401);
    mocks.getSession.mockResolvedValue(sesi("Mahasiswa"));
    expect((await put({ sinta_id: "1" })).status).toBe(403);
    expect(mocks.db.dosen.findUnique).not.toHaveBeenCalled();
  });

  it.each([
    ["Dosen", true],
    ["Kaprodi", true],
    ["Staff_Kaprodi", true],
    ["Admin", true],
    ["Mahasiswa", false],
    ["Umum", false],
  ])("proxy: PUT untuk %s diizinkan=%s", (role, izin) => {
    expect(evaluateRouteRbac("/api/profil", "PUT", sesi(role)).allowed).toBe(izin);
  });
});
