import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { catatLog } from "@/lib/log-aktivitas";
import type { LocalSessionPayload } from "@/lib/session";

/** Tambah dan ubah `sinta_id` milik akun yang login (PRD 5.1). Tidak memicu crawl. */

export const SINTA_ID_PATTERN = /^\d{1,20}$/;

export const PESAN_SINTA_ID_DITAMBAH =
  "SINTA ID tersimpan. Data SINTA belum diambil, tekan tombol sinkron untuk mengisinya.";
export const PESAN_SINTA_ID_SAMA = "SINTA ID tidak berubah.";
export const PESAN_SINTA_ID_DIGANTI = "Data SINTA lama sudah dihapus. Silakan tarik data SINTA ulang.";
export const PESAN_SINTA_ID_DIPAKAI = "SINTA ID ini sudah dipakai akun lain.";
export const PESAN_SEDANG_SINKRON = "Sinkron sedang berjalan. Ubah SINTA ID setelah sinkron selesai.";

export type HasilSimpanSintaId =
  | { ok: true; status: 200 | 201; message: string; dosenId: number; sintaId: string; diganti: boolean }
  | { ok: false; status: 409; message: string };

const tolak = (message: string): HasilSimpanSintaId => ({ ok: false, status: 409, message });

class SedangSinkron extends Error {}

export async function simpanSintaId(session: LocalSessionPayload, sintaId: string): Promise<HasilSimpanSintaId> {
  const milikSendiri = await db.dosen.findUnique({
    where: { user_id: session.sub },
    select: { id: true, sinta_id: true },
  });

  if (milikSendiri?.sinta_id === sintaId) {
    return { ok: true, status: 200, message: PESAN_SINTA_ID_SAMA, dosenId: milikSendiri.id, sintaId, diganti: false };
  }

  const pemilikLain = await db.dosen.findUnique({ where: { sinta_id: sintaId }, select: { id: true } });
  if (pemilikLain) return tolak(PESAN_SINTA_ID_DIPAKAI);

  try {
    if (!milikSendiri) {
      const dibuat = await db.dosen.create({
        data: { user_id: session.sub, sinta_id: sintaId },
        select: { id: true },
      });
      return { ok: true, status: 201, message: PESAN_SINTA_ID_DITAMBAH, dosenId: dibuat.id, sintaId, diganti: false };
    }

    const dihapus = await db.$transaction((tx) => gantiSintaId(tx, milikSendiri.id, sintaId), {
      maxWait: 10_000,
      timeout: 20_000,
    });

    await catatLog({
      userId: session.sub,
      userNama: session.name,
      modul: "7",
      aksi: "ubah",
      objek: "dosen",
      detail:
        `sinta_id ${milikSendiri.sinta_id ?? "(kosong)"} diganti menjadi ${sintaId}. ` +
        `Data terhapus: ${dihapus.publikasi} publikasi, ${dihapus.kegiatan} kegiatan, ` +
        `${dihapus.iprs} HKI, ${dihapus.buku} buku.`,
    });

    return { ok: true, status: 200, message: PESAN_SINTA_ID_DIGANTI, dosenId: milikSendiri.id, sintaId, diganti: true };
  } catch (error) {
    if (error instanceof SedangSinkron) return tolak(PESAN_SEDANG_SINKRON);
    // Dua permintaan memakai sinta_id yang sama pada waktu bersamaan.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return tolak(PESAN_SINTA_ID_DIPAKAI);
    }
    throw error;
  }
}

/**
 * Mengosongkan hasil crawl milik baris dosen, melepas tautan yang berasal dari SINTA, lalu menghapus data yang
 * tidak lagi tertaut ke siapa pun. Hanya data yang baru dilepas yang diperiksa.
 */
async function gantiSintaId(tx: Prisma.TransactionClient, dosenId: number, sintaId: string) {
  // Baris IN_PROGRESS tidak disentuh, supaya crawler tidak menulis data sinta_id lama setelah dikosongkan.
  const diubah = await tx.dosen.updateMany({
    where: { id: dosenId, OR: [{ sync_status: null }, { sync_status: { not: "IN_PROGRESS" } }] },
    data: {
      sinta_id: sintaId,
      nama: null,
      nama_normal: null,
      afiliasi: null,
      departemen: null,
      sync_status: null,
      last_synced_at: null,
    },
  });
  if (diubah.count === 0) throw new SedangSinkron();

  await tx.sintaSkor.deleteMany({ where: { dosen_id: dosenId } });
  await tx.sintaMetrik.deleteMany({ where: { dosen_id: dosenId } });

  // Publikasi menyimpan asal tiap tautan, jadi tautan manual dipertahankan.
  const tautanPublikasi: Prisma.PublikasiDosenWhereInput = { dosen_id: dosenId, source: { not: "manual" } };
  const idPublikasi = (
    await tx.publikasiDosen.findMany({ where: tautanPublikasi, select: { publikasi_id: true } })
  ).map((t) => t.publikasi_id);
  await tx.publikasiDosen.deleteMany({ where: tautanPublikasi });
  const publikasi = await tx.publikasi.deleteMany({
    where: { id: { in: idPublikasi }, publikasi_dosen: { none: {} } },
  });

  // Tautan HKI, buku, dan kegiatan tidak menyimpan asalnya, jadi mengikuti sumber datanya.
  const tautanIprs: Prisma.IprsDosenWhereInput = { dosen_id: dosenId, iprs: { sumber: "sinta" } };
  const idIprs = (await tx.iprsDosen.findMany({ where: tautanIprs, select: { iprs_id: true } })).map((t) => t.iprs_id);
  await tx.iprsDosen.deleteMany({ where: tautanIprs });
  const iprs = await tx.iprs.deleteMany({ where: { id: { in: idIprs }, iprs_dosen: { none: {} } } });

  const tautanBuku: Prisma.BukuDosenWhereInput = { dosen_id: dosenId, buku: { sumber: "sinta" } };
  const idBuku = (await tx.bukuDosen.findMany({ where: tautanBuku, select: { buku_id: true } })).map((t) => t.buku_id);
  await tx.bukuDosen.deleteMany({ where: tautanBuku });
  const buku = await tx.buku.deleteMany({ where: { id: { in: idBuku }, buku_dosen: { none: {} } } });

  // Nama anggota tetap disimpan karena bagian dari data SINTA; hanya dosen_id yang dikosongkan.
  const tautanKegiatan: Prisma.KegiatanAnggotaWhereInput = { dosen_id: dosenId, kegiatan: { sumber: "sinta" } };
  const idKegiatan = (
    await tx.kegiatanAnggota.findMany({ where: tautanKegiatan, select: { kegiatan_id: true } })
  ).map((t) => t.kegiatan_id);
  await tx.kegiatanAnggota.updateMany({ where: tautanKegiatan, data: { dosen_id: null } });
  const kegiatan = await tx.kegiatan.deleteMany({
    where: { id: { in: idKegiatan }, anggota: { none: { dosen_id: { not: null } } } },
  });

  return { publikasi: publikasi.count, kegiatan: kegiatan.count, iprs: iprs.count, buku: buku.count };
}
