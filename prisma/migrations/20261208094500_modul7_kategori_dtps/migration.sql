-- CreateEnum
CREATE TYPE "SumberPembiayaanDtps" AS ENUM ('perguruan_tinggi_mandiri', 'lembaga_dalam_negeri', 'lembaga_luar_negeri');

-- CreateEnum
CREATE TYPE "LuaranPublikasiDtps" AS ENUM ('penelitian', 'pkm');

-- CreateEnum
CREATE TYPE "JenisPublikasiDtps" AS ENUM ('jurnal_tidak_terakreditasi', 'jurnal_nasional_terakreditasi', 'jurnal_internasional', 'jurnal_internasional_bereputasi', 'seminar_wilayah', 'seminar_nasional', 'seminar_internasional', 'media_massa_wilayah', 'media_massa_nasional', 'media_massa_internasional');

-- AlterTable
ALTER TABLE "publikasi" ADD COLUMN "luaran_dtps" "LuaranPublikasiDtps",
ADD COLUMN "jenis_publikasi_dtps" "JenisPublikasiDtps";

-- AlterTable
ALTER TABLE "kegiatan" ADD COLUMN "sumber_pembiayaan_dtps" "SumberPembiayaanDtps";

-- CreateIndex
CREATE INDEX "publikasi_tahun_idx" ON "publikasi"("tahun");
