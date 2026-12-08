import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ctx, jsonRequest, sesi, USER_ID } from "../helpers/fixtures";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  catatLog: vi.fn(),
  db: {
    kegiatan: {
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    publikasi: {
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock("@/lib/session", () => ({ getSession: mocks.getSession }));
vi.mock("@/lib/db", () => ({ db: mocks.db }));
vi.mock("@/lib/log-aktivitas", () => ({ catatLog: mocks.catatLog }));

import { GET as getRekap } from "@/app/api/tridarma/dtps/rekap/route";
import { GET as getKegiatanList } from "@/app/api/tridarma/dtps/kegiatan/route";
import { PATCH as patchKegiatan } from "@/app/api/tridarma/dtps/kegiatan/[id]/route";
import { GET as getPublikasiList } from "@/app/api/tridarma/dtps/publikasi/route";
import { PATCH as patchPublikasi } from "@/app/api/tridarma/dtps/publikasi/[id]/route";
import { GET as getPublicPublikasi } from "@/app/api/tridarma/publikasi/route";
import { GET as getPublicKegiatan } from "@/app/api/tridarma/kegiatan/route";
import { tahunSekarangWib } from "@/lib/dtps";

const URL_KEGIATAN = "http://localhost/api/tridarma/dtps/kegiatan";
const URL_KEGIATAN_ID = "http://localhost/api/tridarma/dtps/kegiatan/11";
const URL_PUBLIKASI = "http://localhost/api/tridarma/dtps/publikasi";
const URL_PUBLIKASI_ID = "http://localhost/api/tridarma/dtps/publikasi/22";

const TANGGAL = new Date("2026-12-08T00:00:00.000Z");

function buatBarisKegiatan(overrides: Record<string, unknown> = {}) {
  return {
    id: 11,
    kunci: "k".repeat(32),
    jenis: "penelitian",
    judul: "Rancang Bangun Sistem Informasi Akademik",
    tahun: tahunSekarangWib(),
    skema: "Penelitian Terapan",
    dana_nominal: "25000000.00",
    sumber_dana: "LPPM UPI",
    sumber_pembiayaan_dtps: null,
    sumber: "sinta",
    created_at: TANGGAL,
    updated_at: TANGGAL,
    anggota: [{ nama: "Dosen Satu", peran: "ketua", dosen_id: 7 }],
    ...overrides,
  };
}

function buatBarisPublikasi(overrides: Record<string, unknown> = {}) {
  return {
    id: 22,
    judul_hash: "h".repeat(32),
    judul: "Analisis Kualitas Perangkat Lunak",
    tahun: tahunSekarangWib(),
    penulis: "Dosen Satu; Dosen Dua",
    jurnal: "Jurnal RPL",
    sitasi: 4,
    link: "https://example.com/paper",
    kuartil: null,
    jenis: "Journal",
    penerbit: "UPI",
    doi: "10.1234/jrpl.1",
    akreditasi: "SINTA 2",
    luaran_dtps: null,
    jenis_publikasi_dtps: null,
    sumber: "sinta",
    created_at: TANGGAL,
    updated_at: TANGGAL,
    publikasi_dosen: [
      {
        dosen_id: 7,
        source: "sinta_garuda",
        urutan_penulis: 1,
        total_penulis: 2,
        sitasi_sumber: 4,
        link_sumber: null,
        dosen: { id: 7, nama: "Dosen Satu" },
      },
    ],
    ...overrides,
  };
}

async function baca(res: Response) {
  return (await res.json()) as Record<string, unknown>;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  mocks.getSession.mockResolvedValue({ ...sesi("Staff_Kaprodi"), dosen_id: null });
  mocks.db.kegiatan.findMany.mockResolvedValue([buatBarisKegiatan()]);
  mocks.db.kegiatan.count.mockResolvedValue(1);
  mocks.db.publikasi.findMany.mockResolvedValue([buatBarisPublikasi()]);
  mocks.db.publikasi.count.mockResolvedValue(1);
});

describe("Hak akses endpoint DTPS", () => {
  it("401 tanpa sesi untuk semua endpoint baca dan tulis DTPS", async () => {
    mocks.getSession.mockResolvedValue(null);

    expect((await getRekap()).status).toBe(401);
    expect((await getKegiatanList(new NextRequest(URL_KEGIATAN))).status).toBe(401);
    expect((await getPublikasiList(new NextRequest(URL_PUBLIKASI))).status).toBe(401);
    expect(
      (
        await patchKegiatan(
          jsonRequest(URL_KEGIATAN_ID, "PATCH", {
            sumber_pembiayaan_dtps: "perguruan_tinggi_mandiri",
          }),
          ctx("11"),
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await patchPublikasi(
          jsonRequest(URL_PUBLIKASI_ID, "PATCH", {
            luaran_dtps: "penelitian",
            jenis_publikasi_dtps: "jurnal_nasional_terakreditasi",
          }),
          ctx("22"),
        )
      ).status,
    ).toBe(401);
  });

  it.each(["Mahasiswa", "Umum"])(
    "403 untuk peran %s pada semua endpoint DTPS",
    async (peran) => {
      mocks.getSession.mockResolvedValue(sesi(peran));

      expect((await getRekap()).status).toBe(403);
      expect((await getKegiatanList(new NextRequest(URL_KEGIATAN))).status).toBe(403);
      expect((await getPublikasiList(new NextRequest(URL_PUBLIKASI))).status).toBe(403);
    },
  );

  it("Dosen boleh GET rekap dan daftar (bisa_kelola_dtps=false), tetapi ditolak 403 saat PATCH", async () => {
    mocks.getSession.mockResolvedValue({ ...sesi("Dosen"), dosen_id: 7 });

    const resRekap = await getRekap();
    expect(resRekap.status).toBe(200);

    const resKegiatan = await getKegiatanList(new NextRequest(URL_KEGIATAN));
    expect(resKegiatan.status).toBe(200);
    const bodyKegiatan = await baca(resKegiatan);
    expect((bodyKegiatan.items as Record<string, unknown>[])[0]).toMatchObject({
      bisa_kelola_dtps: false,
    });

    const resPatch = await patchKegiatan(
      jsonRequest(URL_KEGIATAN_ID, "PATCH", {
        sumber_pembiayaan_dtps: "perguruan_tinggi_mandiri",
      }),
      ctx("11"),
    );
    expect(resPatch.status).toBe(403);
  });
});

describe("GET /api/tridarma/dtps/rekap", () => {
  it("mengembalikan 4 tabel rekap TS-[n] dan opsi kategori DTPS", async () => {
    const ts = tahunSekarangWib();
    mocks.db.kegiatan.findMany.mockResolvedValue([
      {
        jenis: "penelitian",
        tahun: ts,
        sumber_pembiayaan_dtps: "perguruan_tinggi_mandiri",
      },
      {
        jenis: "pengabdian",
        tahun: ts - 1,
        sumber_pembiayaan_dtps: "lembaga_dalam_negeri",
      },
    ]);
    mocks.db.publikasi.findMany.mockResolvedValue([
      {
        tahun: ts - 3,
        luaran_dtps: "penelitian",
        jenis_publikasi_dtps: "seminar_internasional",
      },
      {
        tahun: ts,
        luaran_dtps: "pkm",
        jenis_publikasi_dtps: "media_massa_nasional",
      },
    ]);

    const res = await getRekap();
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");

    const { data } = (await baca(res)) as { data: Record<string, unknown> };
    expect(data.ts).toBe(ts);
    expect(data).toHaveProperty("opsi");
    expect(
      (data.penelitian as { total: Record<string, number> }).total,
    ).toEqual({ ts_2: 0, ts_1: 0, ts: 1, jumlah: 1 });
    expect((data.pkm as { total: Record<string, number> }).total).toEqual({
      ts_2: 0,
      ts_1: 1,
      ts: 0,
      jumlah: 1,
    });
    expect(
      (data.publikasi_penelitian as { total: Record<string, number> }).total,
    ).toEqual({ ts_3: 1, ts_2: 0, ts_1: 0, ts: 0, jumlah: 1 });
    expect(
      (data.publikasi_pkm as { total: Record<string, number> }).total,
    ).toEqual({ ts_3: 0, ts_2: 0, ts_1: 0, ts: 1, jumlah: 1 });
  });
});

describe("PATCH kategori DTPS kegiatan & publikasi", () => {
  it.each(["Staff_Kaprodi", "Admin", "Kaprodi"])(
    "%s tanpa dosen_id dapat mengubah kategori DTPS kegiatan tanpa mengubah sumber=sinta",
    async (peran) => {
      mocks.getSession.mockResolvedValue({ ...sesi(peran), dosen_id: null });
      mocks.db.kegiatan.findUnique.mockResolvedValue({
        id: 11,
        jenis: "penelitian",
        judul: "Rancang Bangun Sistem Informasi Akademik",
      });
      mocks.db.kegiatan.update.mockResolvedValue(
        buatBarisKegiatan({
          sumber_pembiayaan_dtps: "lembaga_dalam_negeri",
          sumber: "sinta",
        }),
      );

      const res = await patchKegiatan(
        jsonRequest(URL_KEGIATAN_ID, "PATCH", {
          sumber_pembiayaan_dtps: "lembaga_dalam_negeri",
        }),
        ctx("11"),
      );

      expect(res.status).toBe(200);
      expect(mocks.db.kegiatan.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 11 },
          data: { sumber_pembiayaan_dtps: "lembaga_dalam_negeri" },
        }),
      );
      const body = await baca(res);
      expect(body.data).toMatchObject({
        id: 11,
        sumber_pembiayaan_dtps: "lembaga_dalam_negeri",
        sumber: "sinta",
        dana_nominal: 25000000,
        bisa_kelola_dtps: true,
      });
      expect(body.data).not.toHaveProperty("kunci");
      expect(mocks.catatLog).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: USER_ID,
          modul: "7",
          aksi: "ubah",
          objek: "kegiatan",
        }),
      );
    },
  );

  it("memperbarui kategori DTPS publikasi, menolak setengah kategori, dan mengizinkan pengosongan", async () => {
    mocks.db.publikasi.findUnique.mockResolvedValue({
      id: 22,
      judul: "Analisis Kualitas Perangkat Lunak",
      luaran_dtps: null,
      jenis_publikasi_dtps: null,
    });

    // Setengah kategori ditolak 400
    const resGagal = await patchPublikasi(
      jsonRequest(URL_PUBLIKASI_ID, "PATCH", { luaran_dtps: "penelitian" }),
      ctx("22"),
    );
    expect(resGagal.status).toBe(400);
    expect(mocks.db.publikasi.update).not.toHaveBeenCalled();

    // Lengkap diterima 200 tanpa mengubah sumber=sinta
    mocks.db.publikasi.update.mockResolvedValue(
      buatBarisPublikasi({
        luaran_dtps: "pkm",
        jenis_publikasi_dtps: "jurnal_nasional_terakreditasi",
        sumber: "sinta",
      }),
    );

    const resSukses = await patchPublikasi(
      jsonRequest(URL_PUBLIKASI_ID, "PATCH", {
        luaran_dtps: "pkm",
        jenis_publikasi_dtps: "jurnal_nasional_terakreditasi",
      }),
      ctx("22"),
    );
    expect(resSukses.status).toBe(200);
    expect(mocks.db.publikasi.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 22 },
        data: {
          luaran_dtps: "pkm",
          jenis_publikasi_dtps: "jurnal_nasional_terakreditasi",
        },
      }),
    );
    const body = await baca(resSukses);
    expect(body.data).toMatchObject({
      id: 22,
      luaran_dtps: "pkm",
      jenis_publikasi_dtps: "jurnal_nasional_terakreditasi",
      sumber: "sinta",
      bisa_kelola_dtps: true,
    });
    expect(body.data).not.toHaveProperty("judul_hash");
    expect(mocks.catatLog).toHaveBeenCalledWith(
      expect.objectContaining({
        modul: "7",
        aksi: "ubah",
        objek: "publikasi",
      }),
    );
  });

  it("404 bila kegiatan atau publikasi tidak ditemukan", async () => {
    mocks.db.kegiatan.findUnique.mockResolvedValue(null);
    mocks.db.publikasi.findUnique.mockResolvedValue(null);

    expect(
      (
        await patchKegiatan(
          jsonRequest(URL_KEGIATAN_ID, "PATCH", {
            sumber_pembiayaan_dtps: null,
          }),
          ctx("999"),
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await patchPublikasi(
          jsonRequest(URL_PUBLIKASI_ID, "PATCH", {
            luaran_dtps: null,
            jenis_publikasi_dtps: null,
          }),
          ctx("999"),
        )
      ).status,
    ).toBe(404);
  });
});

describe("Isolasi data DTPS dari endpoint baca publik", () => {
  it("endpoint publik /api/tridarma/publikasi dan /api/tridarma/kegiatan menyembunyikan field DTPS dari Umum", async () => {
    mocks.getSession.mockResolvedValue(null);
    mocks.db.publikasi.findMany.mockResolvedValue([
      buatBarisPublikasi({
        luaran_dtps: "penelitian",
        jenis_publikasi_dtps: "jurnal_internasional_bereputasi",
      }),
    ]);
    mocks.db.kegiatan.findMany.mockResolvedValue([
      buatBarisKegiatan({
        sumber_pembiayaan_dtps: "perguruan_tinggi_mandiri",
      }),
    ]);

    const resPub = await getPublicPublikasi(
      new NextRequest("http://localhost/api/tridarma/publikasi"),
    );
    const bodyPub = await baca(resPub);
    const itemPub = (bodyPub.items as Record<string, unknown>[])[0];
    expect(itemPub).not.toHaveProperty("luaran_dtps");
    expect(itemPub).not.toHaveProperty("jenis_publikasi_dtps");

    const resKeg = await getPublicKegiatan(
      new NextRequest("http://localhost/api/tridarma/kegiatan"),
    );
    const bodyKeg = await baca(resKeg);
    const itemKeg = (bodyKeg.items as Record<string, unknown>[])[0];
    expect(itemKeg).not.toHaveProperty("sumber_pembiayaan_dtps");
  });
});
