import { NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import {
  DAFTAR_JENIS_PUBLIKASI_DTPS,
  DAFTAR_LUARAN_PUBLIKASI_DTPS,
  DAFTAR_SUMBER_PEMBIAYAAN_DTPS,
  hitungRekapKegiatanDtps,
  hitungRekapPublikasiDtps,
  labelKategoriPublikasiDtps,
  labelSumberPembiayaanDtps,
  rentangTahunKegiatanDtps,
  rentangTahunPublikasiDtps,
  selesaikanKategoriPublikasiDtps,
  tahunSekarangWib,
  type DtpsKegiatanFilters,
  type DtpsPublikasiFilters,
  type PatchPublikasiDtpsInput,
} from "@/lib/dtps";
import { catatLog } from "@/lib/log-aktivitas";
import { getDtpsPermissions } from "@/lib/rbac";
import { getSession, type LocalSessionPayload } from "@/lib/session";
import { dosenUnik, offsetDari } from "@/lib/tridarma-baca";
import type { SumberPembiayaanDtps } from "@/generated/prisma/client";

export const DTPS_NO_STORE = { "Cache-Control": "no-store" } as const;

const URUTAN_TAHUN = [
  { tahun: { sort: "desc", nulls: "last" } },
  { id: "desc" },
] as const;

export type DtpsAuthResult =
  | { ok: true; session: LocalSessionPayload; canManageDtps: boolean }
  | { ok: false; response: NextResponse };

export async function requireDtpsReader(): Promise<DtpsAuthResult> {
  const session = await getSession();
  const perms = getDtpsPermissions(session);

  if (!perms.isAuthenticated || !session) {
    return {
      ok: false,
      response: NextResponse.json(
        { message: "Silakan login terlebih dahulu." },
        { status: 401 },
      ),
    };
  }

  if (!perms.canViewDtps) {
    return {
      ok: false,
      response: NextResponse.json(
        { message: "Anda tidak memiliki izin untuk mengakses data DTPS." },
        { status: 403 },
      ),
    };
  }

  return { ok: true, session, canManageDtps: perms.canManageDtps };
}

export async function requireDtpsWriter(): Promise<DtpsAuthResult> {
  const session = await getSession();
  const perms = getDtpsPermissions(session);

  if (!perms.isAuthenticated || !session) {
    return {
      ok: false,
      response: NextResponse.json(
        { message: "Silakan login terlebih dahulu." },
        { status: 401 },
      ),
    };
  }

  if (!perms.canManageDtps) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          message:
            "Hanya Kaprodi atau Staff Kaprodi yang dapat mengubah kategori DTPS.",
        },
        { status: 403 },
      ),
    };
  }

  return { ok: true, session, canManageDtps: true };
}

export async function ambilRekapDtps(now: Date = new Date()) {
  const ts = tahunSekarangWib(now);
  const batasKegiatan = rentangTahunKegiatanDtps(ts);
  const batasPublikasi = rentangTahunPublikasiDtps(ts);

  const [barisKegiatan, barisPublikasi] = await Promise.all([
    db.kegiatan.findMany({
      where: {
        tahun: { gte: batasKegiatan.tahunMin, lte: batasKegiatan.tahunMax },
      },
      select: {
        jenis: true,
        tahun: true,
        sumber_pembiayaan_dtps: true,
      },
    }),
    db.publikasi.findMany({
      where: {
        tahun: { gte: batasPublikasi.tahunMin, lte: batasPublikasi.tahunMax },
      },
      select: {
        tahun: true,
        luaran_dtps: true,
        jenis_publikasi_dtps: true,
      },
    }),
  ]);

  const dataPenelitian = barisKegiatan.filter((k) => k.jenis === "penelitian");
  const dataPkm = barisKegiatan.filter((k) => k.jenis === "pengabdian");

  const rekapPenelitian = hitungRekapKegiatanDtps(ts, dataPenelitian);
  const rekapPkm = hitungRekapKegiatanDtps(ts, dataPkm);
  const rekapPublikasi = hitungRekapPublikasiDtps(ts, barisPublikasi);

  return {
    ts,
    opsi: {
      sumber_pembiayaan_dtps: DAFTAR_SUMBER_PEMBIAYAAN_DTPS,
      luaran_dtps: DAFTAR_LUARAN_PUBLIKASI_DTPS,
      jenis_publikasi_dtps: DAFTAR_JENIS_PUBLIKASI_DTPS,
    },
    penelitian: rekapPenelitian,
    pkm: rekapPkm,
    publikasi_penelitian: rekapPublikasi.penelitian,
    publikasi_pkm: rekapPublikasi.pkm,
    publikasi_belum_dikategorikan: rekapPublikasi.belum_dikategorikan,
  };
}

const DTPS_KEGIATAN_INCLUDE = {
  anggota: {
    select: { nama: true, peran: true, dosen_id: true },
    orderBy: [{ peran: "asc" }, { nama: "asc" }],
  },
} satisfies Prisma.KegiatanInclude;

type BarisDtpsKegiatan = Prisma.KegiatanGetPayload<{
  include: typeof DTPS_KEGIATAN_INCLUDE;
}>;

function bentukDtpsKegiatan(baris: BarisDtpsKegiatan, canManageDtps: boolean) {
  const { kunci: _kunci, anggota, dana_nominal, ...isi } = baris;
  void _kunci;
  return {
    ...isi,
    dana_nominal: Number(dana_nominal),
    peserta: anggota,
    bisa_kelola_dtps: canManageDtps,
  };
}

export function buildDtpsKegiatanWhere(
  f: DtpsKegiatanFilters,
  ts: number,
): Prisma.KegiatanWhereInput {
  const syarat: Prisma.KegiatanWhereInput[] = [];

  if (f.jenis) syarat.push({ jenis: f.jenis });
  if (f.tahun !== undefined) syarat.push({ tahun: f.tahun });
  if (f.rentangTs) {
    const { tahunMin, tahunMax } = rentangTahunKegiatanDtps(ts);
    syarat.push({ tahun: { gte: tahunMin, lte: tahunMax } });
  }
  if (f.sumberPembiayaanDtps) {
    syarat.push({ sumber_pembiayaan_dtps: f.sumberPembiayaanDtps });
  }
  if (f.statusKategori === "sudah") {
    syarat.push({ sumber_pembiayaan_dtps: { not: null } });
  } else if (f.statusKategori === "belum") {
    syarat.push({ sumber_pembiayaan_dtps: null });
  }
  if (f.dosenId !== undefined) {
    syarat.push({ anggota: { some: { dosen_id: f.dosenId } } });
  }
  if (f.q) {
    syarat.push({ judul: { contains: f.q, mode: "insensitive" } });
  }

  return syarat.length > 0 ? { AND: syarat } : {};
}

export async function daftarDtpsKegiatan(
  f: DtpsKegiatanFilters,
  canManageDtps: boolean,
  now: Date = new Date(),
) {
  const ts = tahunSekarangWib(now);
  const where = buildDtpsKegiatanWhere(f, ts);

  const [baris, total] = await Promise.all([
    db.kegiatan.findMany({
      where,
      include: DTPS_KEGIATAN_INCLUDE,
      orderBy: [...URUTAN_TAHUN],
      ...offsetDari(f),
    }),
    db.kegiatan.count({ where }),
  ]);

  return {
    items: baris.map((b) => bentukDtpsKegiatan(b, canManageDtps)),
    total,
  };
}

export async function ubahKategoriDtpsKegiatan(args: {
  id: number;
  sumberPembiayaanDtps: SumberPembiayaanDtps | null;
  session: LocalSessionPayload;
}) {
  const existing = await db.kegiatan.findUnique({
    where: { id: args.id },
    select: { id: true, jenis: true, judul: true },
  });
  if (!existing) {
    return {
      status: 404 as const,
      body: { message: "Kegiatan tidak ditemukan." },
    };
  }

  // Hanya kolom kategori DTPS yang diubah; kolom `sumber` tetap agar aturan gabung crawl SINTA tidak terganggu.
  const updated = await db.kegiatan.update({
    where: { id: args.id },
    data: { sumber_pembiayaan_dtps: args.sumberPembiayaanDtps },
    include: DTPS_KEGIATAN_INCLUDE,
  });

  await catatLog({
    userId: args.session.sub,
    userNama: args.session.name,
    modul: "7",
    aksi: "ubah",
    objek: "kegiatan",
    detail: `Kategori DTPS ${existing.jenis}: ${existing.judul} (${labelSumberPembiayaanDtps(args.sumberPembiayaanDtps)})`,
  });

  return {
    status: 200 as const,
    body: {
      message: "Kategori DTPS kegiatan berhasil diperbarui.",
      data: bentukDtpsKegiatan(updated, true),
    },
  };
}

const DTPS_PUBLIKASI_INCLUDE = {
  publikasi_dosen: {
    select: {
      dosen_id: true,
      source: true,
      dosen: { select: { id: true, nama: true } },
    },
    orderBy: [{ dosen_id: "asc" }, { source: "asc" }],
  },
} satisfies Prisma.PublikasiInclude;

type BarisDtpsPublikasi = Prisma.PublikasiGetPayload<{
  include: typeof DTPS_PUBLIKASI_INCLUDE;
}>;

function bentukDtpsPublikasi(
  baris: BarisDtpsPublikasi,
  canManageDtps: boolean,
) {
  const { judul_hash: _hash, publikasi_dosen, ...isi } = baris;
  void _hash;
  return {
    ...isi,
    dosen: dosenUnik(publikasi_dosen),
    sumber_artikel: [...new Set(publikasi_dosen.map((d) => d.source))],
    bisa_kelola_dtps: canManageDtps,
  };
}

export function buildDtpsPublikasiWhere(
  f: DtpsPublikasiFilters,
  ts: number,
): Prisma.PublikasiWhereInput {
  const syarat: Prisma.PublikasiWhereInput[] = [];

  if (f.luaranDtps) {
    if (f.sertakanBelum && f.statusKategori === "semua" && !f.jenisPublikasiDtps) {
      syarat.push({
        OR: [
          { luaran_dtps: f.luaranDtps, jenis_publikasi_dtps: { not: null } },
          { luaran_dtps: null },
          { jenis_publikasi_dtps: null },
        ],
      });
    } else {
      syarat.push({ luaran_dtps: f.luaranDtps });
    }
  }
  if (f.jenisPublikasiDtps) {
    syarat.push({ jenis_publikasi_dtps: f.jenisPublikasiDtps });
  }
  if (f.tahun !== undefined) syarat.push({ tahun: f.tahun });
  if (f.rentangTs) {
    const { tahunMin, tahunMax } = rentangTahunPublikasiDtps(ts);
    syarat.push({ tahun: { gte: tahunMin, lte: tahunMax } });
  }
  if (f.statusKategori === "sudah") {
    syarat.push({
      luaran_dtps: { not: null },
      jenis_publikasi_dtps: { not: null },
    });
  } else if (f.statusKategori === "belum") {
    syarat.push({
      OR: [{ luaran_dtps: null }, { jenis_publikasi_dtps: null }],
    });
  }
  if (f.dosenId !== undefined) {
    syarat.push({ publikasi_dosen: { some: { dosen_id: f.dosenId } } });
  }
  if (f.q) {
    syarat.push({ judul: { contains: f.q, mode: "insensitive" } });
  }

  return syarat.length > 0 ? { AND: syarat } : {};
}

export async function daftarDtpsPublikasi(
  f: DtpsPublikasiFilters,
  canManageDtps: boolean,
  now: Date = new Date(),
) {
  const ts = tahunSekarangWib(now);
  const where = buildDtpsPublikasiWhere(f, ts);

  const [baris, total] = await Promise.all([
    db.publikasi.findMany({
      where,
      include: DTPS_PUBLIKASI_INCLUDE,
      orderBy: [...URUTAN_TAHUN],
      ...offsetDari(f),
    }),
    db.publikasi.count({ where }),
  ]);

  return {
    items: baris.map((b) => bentukDtpsPublikasi(b, canManageDtps)),
    total,
  };
}

export async function ubahKategoriDtpsPublikasi(args: {
  id: number;
  patch: PatchPublikasiDtpsInput;
  session: LocalSessionPayload;
}) {
  const existing = await db.publikasi.findUnique({
    where: { id: args.id },
    select: {
      id: true,
      judul: true,
      luaran_dtps: true,
      jenis_publikasi_dtps: true,
    },
  });
  if (!existing) {
    return {
      status: 404 as const,
      body: { message: "Publikasi tidak ditemukan." },
    };
  }

  const resolved = selesaikanKategoriPublikasiDtps(existing, args.patch);
  if (!resolved.ok) {
    return {
      status: 400 as const,
      body: { message: resolved.message },
    };
  }

  const updated = await db.publikasi.update({
    where: { id: args.id },
    data: {
      luaran_dtps: resolved.value.luaran_dtps,
      jenis_publikasi_dtps: resolved.value.jenis_publikasi_dtps,
    },
    include: DTPS_PUBLIKASI_INCLUDE,
  });

  await catatLog({
    userId: args.session.sub,
    userNama: args.session.name,
    modul: "7",
    aksi: "ubah",
    objek: "publikasi",
    detail: `Kategori DTPS publikasi: ${existing.judul} (${labelKategoriPublikasiDtps(resolved.value.luaran_dtps, resolved.value.jenis_publikasi_dtps)})`,
  });

  return {
    status: 200 as const,
    body: {
      message: "Kategori DTPS publikasi berhasil diperbarui.",
      data: bentukDtpsPublikasi(updated, true),
    },
  };
}
