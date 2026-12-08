import { describe, expect, it } from "vitest";
import {
  DAFTAR_JENIS_PUBLIKASI_DTPS,
  DAFTAR_SUMBER_PEMBIAYAAN_DTPS,
  hitungRekapKegiatanDtps,
  hitungRekapPublikasiDtps,
  parseDtpsKegiatanFilters,
  parseDtpsPublikasiFilters,
  parsePatchKegiatanDtpsPayload,
  parsePatchPublikasiDtpsPayload,
  rentangTahunKegiatanDtps,
  rentangTahunPublikasiDtps,
  selesaikanKategoriPublikasiDtps,
  tahunSekarangWib,
} from "@/lib/dtps";

describe("tahunSekarangWib dan rentang tahun TS-[n]", () => {
  it("menghitung tahun mengikuti zona waktu WIB (UTC+7)", () => {
    expect(tahunSekarangWib(new Date("2026-12-31T16:59:59.000Z"))).toBe(2026);
    expect(tahunSekarangWib(new Date("2026-12-31T17:00:00.000Z"))).toBe(2027);
  });

  it("rentang kegiatan 3 tahun (TS-2 s.d. TS) dan publikasi 4 tahun (TS-3 s.d. TS)", () => {
    const kegiatan = rentangTahunKegiatanDtps(2026);
    expect(kegiatan).toEqual({
      ts: 2026,
      tahunMin: 2024,
      tahunMax: 2026,
      kolom: [
        { kunci: "ts_2", label: "TS-2", tahun: 2024 },
        { kunci: "ts_1", label: "TS-1", tahun: 2025 },
        { kunci: "ts", label: "TS", tahun: 2026 },
      ],
    });

    const publikasi = rentangTahunPublikasiDtps(2026);
    expect(publikasi).toEqual({
      ts: 2026,
      tahunMin: 2023,
      tahunMax: 2026,
      kolom: [
        { kunci: "ts_3", label: "TS-3", tahun: 2023 },
        { kunci: "ts_2", label: "TS-2", tahun: 2024 },
        { kunci: "ts_1", label: "TS-1", tahun: 2025 },
        { kunci: "ts", label: "TS", tahun: 2026 },
      ],
    });
  });
});

describe("hitungRekapKegiatanDtps", () => {
  it("menjumlahkan per sumber pembiayaan, total kolom, dan memisahkan yang belum dikategorikan", () => {
    const hasil = hitungRekapKegiatanDtps(2026, [
      { tahun: 2024, sumber_pembiayaan_dtps: "perguruan_tinggi_mandiri" },
      { tahun: 2025, sumber_pembiayaan_dtps: "perguruan_tinggi_mandiri" },
      { tahun: 2025, sumber_pembiayaan_dtps: "perguruan_tinggi_mandiri" },
      { tahun: 2026, sumber_pembiayaan_dtps: "lembaga_dalam_negeri" },
      { tahun: 2026, sumber_pembiayaan_dtps: null },
      { tahun: 2024, sumber_pembiayaan_dtps: null },
      // Di luar rentang TS-2..TS atau tahun kosong diabaikan
      { tahun: 2023, sumber_pembiayaan_dtps: "perguruan_tinggi_mandiri" },
      { tahun: 2027, sumber_pembiayaan_dtps: "lembaga_luar_negeri" },
      { tahun: null, sumber_pembiayaan_dtps: "lembaga_luar_negeri" },
    ]);

    expect(hasil.baris).toHaveLength(DAFTAR_SUMBER_PEMBIAYAAN_DTPS.length);
    expect(hasil.baris[0]).toMatchObject({
      no: 1,
      kode: "perguruan_tinggi_mandiri",
      ts_2: 1,
      ts_1: 2,
      ts: 0,
      jumlah: 3,
    });
    expect(hasil.baris[1]).toMatchObject({
      no: 2,
      kode: "lembaga_dalam_negeri",
      ts_2: 0,
      ts_1: 0,
      ts: 1,
      jumlah: 1,
    });
    expect(hasil.baris[2]).toMatchObject({
      no: 3,
      kode: "lembaga_luar_negeri",
      ts_2: 0,
      ts_1: 0,
      ts: 0,
      jumlah: 0,
    });
    expect(hasil.total).toEqual({ ts_2: 1, ts_1: 2, ts: 1, jumlah: 4 });
    expect(hasil.belum_dikategorikan).toEqual({
      ts_2: 1,
      ts_1: 0,
      ts: 1,
      jumlah: 2,
    });
  });
});

describe("hitungRekapPublikasiDtps", () => {
  it("memisahkan publikasi penelitian dan PkM ke 10 jenis publikasi pada TS-3 s.d. TS", () => {
    const hasil = hitungRekapPublikasiDtps(2026, [
      {
        tahun: 2023,
        luaran_dtps: "penelitian",
        jenis_publikasi_dtps: "jurnal_nasional_terakreditasi",
      },
      {
        tahun: 2025,
        luaran_dtps: "penelitian",
        jenis_publikasi_dtps: "jurnal_internasional_bereputasi",
      },
      {
        tahun: 2026,
        luaran_dtps: "penelitian",
        jenis_publikasi_dtps: "jurnal_internasional_bereputasi",
      },
      {
        tahun: 2024,
        luaran_dtps: "pkm",
        jenis_publikasi_dtps: "media_massa_nasional",
      },
      {
        tahun: 2026,
        luaran_dtps: "pkm",
        jenis_publikasi_dtps: "seminar_nasional",
      },
      // Belum dikategorikan
      { tahun: 2026, luaran_dtps: null, jenis_publikasi_dtps: null },
      {
        tahun: 2025,
        luaran_dtps: "penelitian",
        jenis_publikasi_dtps: null,
      },
      // Di luar TS-3..TS
      {
        tahun: 2022,
        luaran_dtps: "penelitian",
        jenis_publikasi_dtps: "seminar_internasional",
      },
    ]);

    expect(hasil.penelitian.baris).toHaveLength(
      DAFTAR_JENIS_PUBLIKASI_DTPS.length,
    );
    expect(hasil.pkm.baris).toHaveLength(DAFTAR_JENIS_PUBLIKASI_DTPS.length);

    const jurnalNasPen = hasil.penelitian.baris.find(
      (b) => b.kode === "jurnal_nasional_terakreditasi",
    )!;
    expect(jurnalNasPen).toMatchObject({
      no: 2,
      ts_3: 1,
      ts_2: 0,
      ts_1: 0,
      ts: 0,
      jumlah: 1,
    });

    const jurnalIntRepPen = hasil.penelitian.baris.find(
      (b) => b.kode === "jurnal_internasional_bereputasi",
    )!;
    expect(jurnalIntRepPen).toMatchObject({
      no: 4,
      ts_3: 0,
      ts_2: 0,
      ts_1: 1,
      ts: 1,
      jumlah: 2,
    });
    expect(hasil.penelitian.total).toEqual({
      ts_3: 1,
      ts_2: 0,
      ts_1: 1,
      ts: 1,
      jumlah: 3,
    });

    const mediaNasPkm = hasil.pkm.baris.find(
      (b) => b.kode === "media_massa_nasional",
    )!;
    expect(mediaNasPkm).toMatchObject({
      no: 9,
      ts_3: 0,
      ts_2: 1,
      ts_1: 0,
      ts: 0,
      jumlah: 1,
    });
    expect(hasil.pkm.total).toEqual({
      ts_3: 0,
      ts_2: 1,
      ts_1: 0,
      ts: 1,
      jumlah: 2,
    });

    expect(hasil.belum_dikategorikan).toMatchObject({
      ts_3: 0,
      ts_2: 0,
      ts_1: 1,
      ts: 1,
      jumlah: 2,
    });
  });
});

describe("validasi payload PATCH DTPS", () => {
  it("parsePatchKegiatanDtpsPayload menerima snake_case, camelCase, serta null/kosong", () => {
    expect(
      parsePatchKegiatanDtpsPayload({
        sumber_pembiayaan_dtps: "perguruan_tinggi_mandiri",
      }),
    ).toEqual({
      ok: true,
      value: { sumber_pembiayaan_dtps: "perguruan_tinggi_mandiri" },
    });

    expect(
      parsePatchKegiatanDtpsPayload({ sumberPembiayaanDtps: "" }),
    ).toEqual({
      ok: true,
      value: { sumber_pembiayaan_dtps: null },
    });

    expect(parsePatchKegiatanDtpsPayload({})).toMatchObject({ ok: false });
    expect(
      parsePatchKegiatanDtpsPayload({ sumber_pembiayaan_dtps: "hibah_mars" }),
    ).toMatchObject({ ok: false });
  });

  it("parsePatchPublikasiDtpsPayload dan selesaikanKategoriPublikasiDtps menjaga pasangan luaran & jenis", () => {
    const patchLengkap = parsePatchPublikasiDtpsPayload({
      luaran_dtps: "pengabdian",
      jenis_publikasi_dtps: "seminar_nasional",
    });
    expect(patchLengkap).toEqual({
      ok: true,
      value: {
        luaran_dtps: "pkm",
        jenis_publikasi_dtps: "seminar_nasional",
      },
    });

    if (patchLengkap.ok) {
      expect(
        selesaikanKategoriPublikasiDtps(
          { luaran_dtps: null, jenis_publikasi_dtps: null },
          patchLengkap.value,
        ),
      ).toEqual({
        ok: true,
        value: {
          luaran_dtps: "pkm",
          jenis_publikasi_dtps: "seminar_nasional",
        },
      });
    }

    // Setengah terisi ditolak
    const hanyaLuaran = parsePatchPublikasiDtpsPayload({
      luaran_dtps: "penelitian",
    });
    expect(hanyaLuaran.ok).toBe(true);
    if (hanyaLuaran.ok) {
      expect(
        selesaikanKategoriPublikasiDtps(
          { luaran_dtps: null, jenis_publikasi_dtps: null },
          hanyaLuaran.value,
        ),
      ).toMatchObject({ ok: false });
    }

    // Pembaruan parsial pada data yang sudah lengkap diizinkan
    const ubahJenisSaja = parsePatchPublikasiDtpsPayload({
      jenisPublikasiDtps: "seminar_internasional",
    });
    expect(ubahJenisSaja.ok).toBe(true);
    if (ubahJenisSaja.ok) {
      expect(
        selesaikanKategoriPublikasiDtps(
          {
            luaran_dtps: "penelitian",
            jenis_publikasi_dtps: "seminar_nasional",
          },
          ubahJenisSaja.value,
        ),
      ).toEqual({
        ok: true,
        value: {
          luaran_dtps: "penelitian",
          jenis_publikasi_dtps: "seminar_internasional",
        },
      });
    }
  });
});

describe("parseDtpsKegiatanFilters & parseDtpsPublikasiFilters", () => {
  it("menerima alias pkm, status_kategori, dan rentang_ts", () => {
    const fk = parseDtpsKegiatanFilters(
      new URLSearchParams(
        "jenis=pkm&status_kategori=belum&rentang_ts=true&page=2&pageSize=20",
      ),
    );
    expect(fk).toEqual({
      ok: true,
      value: {
        jenis: "pengabdian",
        sumberPembiayaanDtps: undefined,
        dosenId: undefined,
        tahun: undefined,
        rentangTs: true,
        statusKategori: "belum",
        q: undefined,
        page: 2,
        pageSize: 20,
      },
    });

    const fp = parseDtpsPublikasiFilters(
      new URLSearchParams(
        "luaran_dtps=penelitian&jenis_publikasi_dtps=seminar_wilayah&status_kategori=sudah&sertakan_belum=true",
      ),
    );
    expect(fp).toMatchObject({
      ok: true,
      value: {
        luaranDtps: "penelitian",
        jenisPublikasiDtps: "seminar_wilayah",
        statusKategori: "sudah",
        rentangTs: false,
        sertakanBelum: true,
      },
    });
  });

  it("menolak nilai filter yang tidak valid", () => {
    expect(
      parseDtpsKegiatanFilters(new URLSearchParams("jenis=kuliah")),
    ).toMatchObject({ ok: false });
    expect(
      parseDtpsKegiatanFilters(new URLSearchParams("status_kategori=ragu")),
    ).toMatchObject({ ok: false });
    expect(
      parseDtpsPublikasiFilters(new URLSearchParams("rentang_ts=mungkin")),
    ).toMatchObject({ ok: false });
  });
});
