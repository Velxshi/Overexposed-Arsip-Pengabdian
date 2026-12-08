import type {
  JenisKegiatan,
  JenisPublikasiDtps,
  LuaranPublikasiDtps,
  SumberPembiayaanDtps,
} from "@/generated/prisma/client";
import type { FieldResult } from "@/lib/tridarma";
import type { Halaman } from "@/lib/tridarma-baca";

const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === "object" && raw !== null && !Array.isArray(raw);
}

export interface OpsiSumberPembiayaanDtps {
  no: number;
  kode: SumberPembiayaanDtps;
  label: string;
}

export interface OpsiLuaranPublikasiDtps {
  kode: LuaranPublikasiDtps;
  label: string;
}

export interface OpsiJenisPublikasiDtps {
  no: number;
  kode: JenisPublikasiDtps;
  label: string;
}

export const DAFTAR_SUMBER_PEMBIAYAAN_DTPS: readonly OpsiSumberPembiayaanDtps[] = [
  { no: 1, kode: "perguruan_tinggi_mandiri", label: "a) Perguruan tinggi / b) Mandiri" },
  { no: 2, kode: "lembaga_dalam_negeri", label: "Lembaga dalam negeri (di luar PT)" },
  { no: 3, kode: "lembaga_luar_negeri", label: "Lembaga luar negeri" },
];

export const DAFTAR_LUARAN_PUBLIKASI_DTPS: readonly OpsiLuaranPublikasiDtps[] = [
  { kode: "penelitian", label: "Penelitian" },
  { kode: "pkm", label: "PkM" },
];

export const DAFTAR_JENIS_PUBLIKASI_DTPS: readonly OpsiJenisPublikasiDtps[] = [
  { no: 1, kode: "jurnal_tidak_terakreditasi", label: "Jurnal penelitian tidak terakreditasi" },
  { no: 2, kode: "jurnal_nasional_terakreditasi", label: "Jurnal penelitian nasional terakreditasi" },
  { no: 3, kode: "jurnal_internasional", label: "Jurnal penelitian internasional" },
  { no: 4, kode: "jurnal_internasional_bereputasi", label: "Jurnal penelitian internasional bereputasi" },
  { no: 5, kode: "seminar_wilayah", label: "Seminar wilayah/lokal/perguruan tinggi" },
  { no: 6, kode: "seminar_nasional", label: "Seminar nasional" },
  { no: 7, kode: "seminar_internasional", label: "Seminar internasional" },
  { no: 8, kode: "media_massa_wilayah", label: "Tulisan di media massa wilayah" },
  { no: 9, kode: "media_massa_nasional", label: "Tulisan di media massa nasional" },
  { no: 10, kode: "media_massa_internasional", label: "Tulisan di media massa internasional" },
];

const SUMBER_PEMBIAYAAN_SET = new Set<string>(
  DAFTAR_SUMBER_PEMBIAYAAN_DTPS.map((item) => item.kode),
);
const JENIS_PUBLIKASI_SET = new Set<string>(
  DAFTAR_JENIS_PUBLIKASI_DTPS.map((item) => item.kode),
);

const MAX_PANJANG_Q = 200;
const MAX_INT4 = 2_147_483_647;

export type StatusKategoriDtps = "semua" | "sudah" | "belum";

export interface KolomTahunKegiatanDtps {
  kunci: "ts_2" | "ts_1" | "ts";
  label: "TS-2" | "TS-1" | "TS";
  tahun: number;
}

export interface KolomTahunPublikasiDtps {
  kunci: "ts_3" | "ts_2" | "ts_1" | "ts";
  label: "TS-3" | "TS-2" | "TS-1" | "TS";
  tahun: number;
}

export interface HitunganKegiatanDtps {
  ts_2: number;
  ts_1: number;
  ts: number;
  jumlah: number;
}

export interface BarisRekapKegiatanDtps extends OpsiSumberPembiayaanDtps, HitunganKegiatanDtps {}

export interface TabelRekapKegiatanDtps {
  rentang_tahun: KolomTahunKegiatanDtps[];
  baris: BarisRekapKegiatanDtps[];
  total: HitunganKegiatanDtps;
  belum_dikategorikan: HitunganKegiatanDtps;
}

export interface HitunganPublikasiDtps {
  ts_3: number;
  ts_2: number;
  ts_1: number;
  ts: number;
  jumlah: number;
}

export interface BarisRekapPublikasiDtps extends OpsiJenisPublikasiDtps, HitunganPublikasiDtps {}

export interface TabelRekapPublikasiDtps {
  rentang_tahun: KolomTahunPublikasiDtps[];
  baris: BarisRekapPublikasiDtps[];
  total: HitunganPublikasiDtps;
}

export interface HasilRekapPublikasiDtps {
  penelitian: TabelRekapPublikasiDtps;
  pkm: TabelRekapPublikasiDtps;
  belum_dikategorikan: HitunganPublikasiDtps & {
    rentang_tahun: KolomTahunPublikasiDtps[];
  };
}

// Pergantian tahun mengikuti WIB (UTC+7, tanpa DST) agar konsisten dengan batas hari di log aktivitas.
export function tahunSekarangWib(now: Date = new Date()): number {
  const wibMs = now.getTime() + 7 * 60 * 60 * 1000;
  return new Date(wibMs).getUTCFullYear();
}

export function rentangTahunKegiatanDtps(ts: number): {
  ts: number;
  tahunMin: number;
  tahunMax: number;
  kolom: KolomTahunKegiatanDtps[];
} {
  return {
    ts,
    tahunMin: ts - 2,
    tahunMax: ts,
    kolom: [
      { kunci: "ts_2", label: "TS-2", tahun: ts - 2 },
      { kunci: "ts_1", label: "TS-1", tahun: ts - 1 },
      { kunci: "ts", label: "TS", tahun: ts },
    ],
  };
}

export function rentangTahunPublikasiDtps(ts: number): {
  ts: number;
  tahunMin: number;
  tahunMax: number;
  kolom: KolomTahunPublikasiDtps[];
} {
  return {
    ts,
    tahunMin: ts - 3,
    tahunMax: ts,
    kolom: [
      { kunci: "ts_3", label: "TS-3", tahun: ts - 3 },
      { kunci: "ts_2", label: "TS-2", tahun: ts - 2 },
      { kunci: "ts_1", label: "TS-1", tahun: ts - 1 },
      { kunci: "ts", label: "TS", tahun: ts },
    ],
  };
}

function hitunganKegiatanKosong(): HitunganKegiatanDtps {
  return { ts_2: 0, ts_1: 0, ts: 0, jumlah: 0 };
}

function tambahHitunganKegiatan(
  target: HitunganKegiatanDtps,
  selisihTahun: number,
): void {
  if (selisihTahun === 2) target.ts_2 += 1;
  else if (selisihTahun === 1) target.ts_1 += 1;
  else if (selisihTahun === 0) target.ts += 1;
  else return;
  target.jumlah += 1;
}

export function hitungRekapKegiatanDtps(
  ts: number,
  data: readonly {
    tahun: number | null;
    sumber_pembiayaan_dtps: SumberPembiayaanDtps | null;
  }[],
): TabelRekapKegiatanDtps {
  const { kolom } = rentangTahunKegiatanDtps(ts);
  const petaBaris = new Map<SumberPembiayaanDtps, BarisRekapKegiatanDtps>(
    DAFTAR_SUMBER_PEMBIAYAAN_DTPS.map((item) => [
      item.kode,
      { ...item, ...hitunganKegiatanKosong() },
    ]),
  );
  const total = hitunganKegiatanKosong();
  const belumDikategorikan = hitunganKegiatanKosong();

  for (const row of data) {
    if (row.tahun === null) continue;
    const selisih = ts - row.tahun;
    if (selisih < 0 || selisih > 2) continue;

    if (row.sumber_pembiayaan_dtps === null) {
      tambahHitunganKegiatan(belumDikategorikan, selisih);
      continue;
    }

    const baris = petaBaris.get(row.sumber_pembiayaan_dtps);
    if (!baris) continue;
    tambahHitunganKegiatan(baris, selisih);
    tambahHitunganKegiatan(total, selisih);
  }

  return {
    rentang_tahun: kolom,
    baris: DAFTAR_SUMBER_PEMBIAYAAN_DTPS.map((item) => petaBaris.get(item.kode)!),
    total,
    belum_dikategorikan: belumDikategorikan,
  };
}

function hitunganPublikasiKosong(): HitunganPublikasiDtps {
  return { ts_3: 0, ts_2: 0, ts_1: 0, ts: 0, jumlah: 0 };
}

function tambahHitunganPublikasi(
  target: HitunganPublikasiDtps,
  selisihTahun: number,
): void {
  if (selisihTahun === 3) target.ts_3 += 1;
  else if (selisihTahun === 2) target.ts_2 += 1;
  else if (selisihTahun === 1) target.ts_1 += 1;
  else if (selisihTahun === 0) target.ts += 1;
  else return;
  target.jumlah += 1;
}

function buatTabelPublikasiKosong(
  kolom: KolomTahunPublikasiDtps[],
): {
  peta: Map<JenisPublikasiDtps, BarisRekapPublikasiDtps>;
  total: HitunganPublikasiDtps;
  keTabel: () => TabelRekapPublikasiDtps;
} {
  const peta = new Map<JenisPublikasiDtps, BarisRekapPublikasiDtps>(
    DAFTAR_JENIS_PUBLIKASI_DTPS.map((item) => [
      item.kode,
      { ...item, ...hitunganPublikasiKosong() },
    ]),
  );
  const total = hitunganPublikasiKosong();
  return {
    peta,
    total,
    keTabel: () => ({
      rentang_tahun: kolom,
      baris: DAFTAR_JENIS_PUBLIKASI_DTPS.map((item) => peta.get(item.kode)!),
      total,
    }),
  };
}

export function hitungRekapPublikasiDtps(
  ts: number,
  data: readonly {
    tahun: number | null;
    luaran_dtps: LuaranPublikasiDtps | null;
    jenis_publikasi_dtps: JenisPublikasiDtps | null;
  }[],
): HasilRekapPublikasiDtps {
  const { kolom } = rentangTahunPublikasiDtps(ts);
  const tabelPenelitian = buatTabelPublikasiKosong(kolom);
  const tabelPkm = buatTabelPublikasiKosong(kolom);
  const belumDikategorikan = hitunganPublikasiKosong();

  for (const row of data) {
    if (row.tahun === null) continue;
    const selisih = ts - row.tahun;
    if (selisih < 0 || selisih > 3) continue;

    if (row.luaran_dtps === null || row.jenis_publikasi_dtps === null) {
      tambahHitunganPublikasi(belumDikategorikan, selisih);
      continue;
    }

    const sasaran = row.luaran_dtps === "penelitian" ? tabelPenelitian : tabelPkm;
    const baris = sasaran.peta.get(row.jenis_publikasi_dtps);
    if (!baris) continue;
    tambahHitunganPublikasi(baris, selisih);
    tambahHitunganPublikasi(sasaran.total, selisih);
  }

  return {
    penelitian: tabelPenelitian.keTabel(),
    pkm: tabelPkm.keTabel(),
    belum_dikategorikan: {
      rentang_tahun: kolom,
      ...belumDikategorikan,
    },
  };
}

function parseSumberPembiayaanValue(
  raw: unknown,
): FieldResult<SumberPembiayaanDtps | null> {
  if (raw === null) return { ok: true, value: null };
  if (typeof raw !== "string") {
    return {
      ok: false,
      message:
        "Sumber pembiayaan DTPS harus berupa teks kode kategori atau null.",
    };
  }
  const teks = raw.trim().toLowerCase();
  if (!teks) return { ok: true, value: null };
  if (!SUMBER_PEMBIAYAAN_SET.has(teks)) {
    return {
      ok: false,
      message: `Sumber pembiayaan DTPS harus salah satu dari: ${DAFTAR_SUMBER_PEMBIAYAAN_DTPS.map((i) => i.kode).join(", ")}, atau null.`,
    };
  }
  return { ok: true, value: teks as SumberPembiayaanDtps };
}

function parseLuaranPublikasiValue(
  raw: unknown,
): FieldResult<LuaranPublikasiDtps | null> {
  if (raw === null) return { ok: true, value: null };
  if (typeof raw !== "string") {
    return {
      ok: false,
      message: "Luaran DTPS harus bernilai penelitian, pkm, atau null.",
    };
  }
  const teks = raw.trim().toLowerCase();
  if (!teks) return { ok: true, value: null };
  if (teks === "penelitian") return { ok: true, value: "penelitian" };
  if (teks === "pkm" || teks === "pengabdian") return { ok: true, value: "pkm" };
  return {
    ok: false,
    message: "Luaran DTPS harus bernilai penelitian, pkm, atau null.",
  };
}

function parseJenisPublikasiValue(
  raw: unknown,
): FieldResult<JenisPublikasiDtps | null> {
  if (raw === null) return { ok: true, value: null };
  if (typeof raw !== "string") {
    return {
      ok: false,
      message: "Jenis publikasi DTPS harus berupa teks kode kategori atau null.",
    };
  }
  const teks = raw.trim().toLowerCase();
  if (!teks) return { ok: true, value: null };
  if (!JENIS_PUBLIKASI_SET.has(teks)) {
    return {
      ok: false,
      message: `Jenis publikasi DTPS harus salah satu dari: ${DAFTAR_JENIS_PUBLIKASI_DTPS.map((i) => i.kode).join(", ")}, atau null.`,
    };
  }
  return { ok: true, value: teks as JenisPublikasiDtps };
}

export function parsePatchKegiatanDtpsPayload(
  rawBody: unknown,
): FieldResult<{ sumber_pembiayaan_dtps: SumberPembiayaanDtps | null }> {
  if (!isPlainObject(rawBody)) {
    return { ok: false, message: "Body request tidak valid." };
  }

  const hasSnake = "sumber_pembiayaan_dtps" in rawBody;
  const hasCamel = "sumberPembiayaanDtps" in rawBody;
  if (!hasSnake && !hasCamel) {
    return {
      ok: false,
      message: "Field sumber_pembiayaan_dtps wajib dikirim.",
    };
  }

  const rawValue = hasSnake
    ? rawBody.sumber_pembiayaan_dtps
    : rawBody.sumberPembiayaanDtps;
  const parsed = parseSumberPembiayaanValue(rawValue);
  if (!parsed.ok) return parsed;

  return { ok: true, value: { sumber_pembiayaan_dtps: parsed.value } };
}

export interface PatchPublikasiDtpsInput {
  luaran_dtps?: LuaranPublikasiDtps | null;
  jenis_publikasi_dtps?: JenisPublikasiDtps | null;
}

export function parsePatchPublikasiDtpsPayload(
  rawBody: unknown,
): FieldResult<PatchPublikasiDtpsInput> {
  if (!isPlainObject(rawBody)) {
    return { ok: false, message: "Body request tidak valid." };
  }

  const hasLuaran = "luaran_dtps" in rawBody || "luaranDtps" in rawBody;
  const hasJenis =
    "jenis_publikasi_dtps" in rawBody || "jenisPublikasiDtps" in rawBody;

  if (!hasLuaran && !hasJenis) {
    return {
      ok: false,
      message:
        "Minimal salah satu dari field luaran_dtps atau jenis_publikasi_dtps wajib dikirim.",
    };
  }

  const hasil: PatchPublikasiDtpsInput = {};

  if (hasLuaran) {
    const rawLuaran =
      "luaran_dtps" in rawBody ? rawBody.luaran_dtps : rawBody.luaranDtps;
    const parsed = parseLuaranPublikasiValue(rawLuaran);
    if (!parsed.ok) return parsed;
    hasil.luaran_dtps = parsed.value;
  }

  if (hasJenis) {
    const rawJenis =
      "jenis_publikasi_dtps" in rawBody
        ? rawBody.jenis_publikasi_dtps
        : rawBody.jenisPublikasiDtps;
    const parsed = parseJenisPublikasiValue(rawJenis);
    if (!parsed.ok) return parsed;
    hasil.jenis_publikasi_dtps = parsed.value;
  }

  return { ok: true, value: hasil };
}

// Menjaga publikasi tidak setengah terkategori (misalnya punya luaran tetapi tanpa jenis publikasi).
export function selesaikanKategoriPublikasiDtps(
  existing: {
    luaran_dtps: LuaranPublikasiDtps | null;
    jenis_publikasi_dtps: JenisPublikasiDtps | null;
  },
  patch: PatchPublikasiDtpsInput,
): FieldResult<{
  luaran_dtps: LuaranPublikasiDtps | null;
  jenis_publikasi_dtps: JenisPublikasiDtps | null;
}> {
  const nextLuaran =
    patch.luaran_dtps !== undefined ? patch.luaran_dtps : existing.luaran_dtps;
  const nextJenis =
    patch.jenis_publikasi_dtps !== undefined
      ? patch.jenis_publikasi_dtps
      : existing.jenis_publikasi_dtps;

  if ((nextLuaran === null) !== (nextJenis === null)) {
    return {
      ok: false,
      message:
        "Luaran DTPS (penelitian/pkm) dan jenis publikasi DTPS harus diisi keduanya, atau dikosongkan keduanya.",
    };
  }

  return {
    ok: true,
    value: {
      luaran_dtps: nextLuaran,
      jenis_publikasi_dtps: nextJenis,
    },
  };
}

export interface DtpsBaseFilters extends Halaman {
  dosenId?: number;
  tahun?: number;
  rentangTs: boolean;
  statusKategori: StatusKategoriDtps;
  q?: string;
}

export interface DtpsKegiatanFilters extends DtpsBaseFilters {
  jenis?: JenisKegiatan;
  sumberPembiayaanDtps?: SumberPembiayaanDtps;
}

export interface DtpsPublikasiFilters extends DtpsBaseFilters {
  luaranDtps?: LuaranPublikasiDtps;
  jenisPublikasiDtps?: JenisPublikasiDtps;
  sertakanBelum?: boolean;
}

function parsePositiveInt(
  raw: string | null,
  nama: string,
  min: number,
  max: number,
): FieldResult<number | undefined> {
  const teks = (raw ?? "").trim();
  if (!teks) return { ok: true, value: undefined };
  const angka = Number(teks);
  if (!/^\d+$/.test(teks) || !Number.isSafeInteger(angka) || angka < min || angka > max) {
    return {
      ok: false,
      message: `Parameter ${nama} harus bilangan bulat antara ${min} dan ${max}.`,
    };
  }
  return { ok: true, value: angka };
}

function parseHalaman(params: URLSearchParams): Halaman {
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
  const rawPageSize = Number.parseInt(
    params.get("pageSize") ?? params.get("limit") ?? "",
    10,
  );
  const pageSize = Number.isInteger(rawPageSize)
    ? Math.min(MAX_PAGE_SIZE, Math.max(1, rawPageSize))
    : DEFAULT_PAGE_SIZE;
  return { page, pageSize };
}

function parseStatusKategori(
  raw: string | null,
): FieldResult<StatusKategoriDtps> {
  const teks = (raw ?? "").trim().toLowerCase();
  if (!teks || teks === "semua") return { ok: true, value: "semua" };
  if (teks === "sudah" || teks === "belum") return { ok: true, value: teks };
  return {
    ok: false,
    message: "Parameter status_kategori harus salah satu dari: semua, sudah, belum.",
  };
}

function parseRentangTs(raw: string | null): FieldResult<boolean> {
  const teks = (raw ?? "").trim().toLowerCase();
  if (!teks || teks === "false" || teks === "0") return { ok: true, value: false };
  if (teks === "true" || teks === "1") return { ok: true, value: true };
  return {
    ok: false,
    message: "Parameter rentang_ts harus bernilai true atau false.",
  };
}

function parseBaseDtpsFilters(
  params: URLSearchParams,
): FieldResult<DtpsBaseFilters> {
  const dosenId = parsePositiveInt(params.get("dosen_id"), "dosen_id", 1, MAX_INT4);
  if (!dosenId.ok) return dosenId;

  const tahun = parsePositiveInt(params.get("tahun"), "tahun", 1000, 9999);
  if (!tahun.ok) return tahun;

  const rentangTs = parseRentangTs(params.get("rentang_ts"));
  if (!rentangTs.ok) return rentangTs;

  const statusKategori = parseStatusKategori(params.get("status_kategori"));
  if (!statusKategori.ok) return statusKategori;

  const q = (params.get("q") ?? "").trim();
  if (q.length > MAX_PANJANG_Q) {
    return {
      ok: false,
      message: `Parameter q maksimal ${MAX_PANJANG_Q} karakter.`,
    };
  }

  return {
    ok: true,
    value: {
      dosenId: dosenId.value,
      tahun: tahun.value,
      rentangTs: rentangTs.value,
      statusKategori: statusKategori.value,
      q: q || undefined,
      ...parseHalaman(params),
    },
  };
}

export function parseDtpsKegiatanFilters(
  params: URLSearchParams,
): FieldResult<DtpsKegiatanFilters> {
  const base = parseBaseDtpsFilters(params);
  if (!base.ok) return base;

  let jenis: JenisKegiatan | undefined;
  const rawJenis = (params.get("jenis") ?? "").trim().toLowerCase();
  if (rawJenis) {
    if (rawJenis === "penelitian") jenis = "penelitian";
    else if (rawJenis === "pengabdian" || rawJenis === "pkm") jenis = "pengabdian";
    else {
      return {
        ok: false,
        message: "Parameter jenis harus penelitian atau pengabdian (alias: pkm).",
      };
    }
  }

  let sumberPembiayaanDtps: SumberPembiayaanDtps | undefined;
  const rawSumber = (
    params.get("sumber_pembiayaan_dtps") ??
    params.get("kategori") ??
    ""
  ).trim();
  if (rawSumber) {
    const parsed = parseSumberPembiayaanValue(rawSumber);
    if (!parsed.ok || parsed.value === null) {
      return {
        ok: false,
        message: `Parameter sumber_pembiayaan_dtps harus salah satu dari: ${DAFTAR_SUMBER_PEMBIAYAAN_DTPS.map((i) => i.kode).join(", ")}.`,
      };
    }
    sumberPembiayaanDtps = parsed.value;
  }

  return {
    ok: true,
    value: {
      ...base.value,
      jenis,
      sumberPembiayaanDtps,
    },
  };
}

export function parseDtpsPublikasiFilters(
  params: URLSearchParams,
): FieldResult<DtpsPublikasiFilters> {
  const base = parseBaseDtpsFilters(params);
  if (!base.ok) return base;

  let luaranDtps: LuaranPublikasiDtps | undefined;
  const rawLuaran = (
    params.get("luaran_dtps") ??
    params.get("luaran") ??
    ""
  ).trim();
  if (rawLuaran) {
    const parsed = parseLuaranPublikasiValue(rawLuaran);
    if (!parsed.ok || parsed.value === null) {
      return {
        ok: false,
        message: "Parameter luaran_dtps harus penelitian atau pkm.",
      };
    }
    luaranDtps = parsed.value;
  }

  let jenisPublikasiDtps: JenisPublikasiDtps | undefined;
  const rawJenis = (
    params.get("jenis_publikasi_dtps") ??
    params.get("jenis_dtps") ??
    ""
  ).trim();
  if (rawJenis) {
    const parsed = parseJenisPublikasiValue(rawJenis);
    if (!parsed.ok || parsed.value === null) {
      return {
        ok: false,
        message: `Parameter jenis_publikasi_dtps harus salah satu dari: ${DAFTAR_JENIS_PUBLIKASI_DTPS.map((i) => i.kode).join(", ")}.`,
      };
    }
    jenisPublikasiDtps = parsed.value;
  }

  const sertakanBelum = parseRentangTs(params.get("sertakan_belum"));
  if (!sertakanBelum.ok) {
    return {
      ok: false,
      message: "Parameter sertakan_belum harus bernilai true atau false.",
    };
  }

  return {
    ok: true,
    value: {
      ...base.value,
      luaranDtps,
      jenisPublikasiDtps,
      sertakanBelum: sertakanBelum.value,
    },
  };
}

export function labelSumberPembiayaanDtps(
  kode: SumberPembiayaanDtps | null,
): string {
  if (!kode) return "Belum dikategorikan";
  return (
    DAFTAR_SUMBER_PEMBIAYAAN_DTPS.find((item) => item.kode === kode)?.label ??
    kode
  );
}

export function labelKategoriPublikasiDtps(
  luaran: LuaranPublikasiDtps | null,
  jenis: JenisPublikasiDtps | null,
): string {
  if (!luaran || !jenis) return "Belum dikategorikan";
  const labelLuaran =
    DAFTAR_LUARAN_PUBLIKASI_DTPS.find((item) => item.kode === luaran)?.label ??
    luaran;
  const labelJenis =
    DAFTAR_JENIS_PUBLIKASI_DTPS.find((item) => item.kode === jenis)?.label ??
    jenis;
  return `${labelLuaran} - ${labelJenis}`;
}
