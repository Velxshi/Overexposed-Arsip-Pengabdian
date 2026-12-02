import { describe, expect, it } from "vitest";
import { tambahNamaKeTeks } from "@/lib/nama-penulis";

describe("tambahNamaKeTeks", () => {
  it.each([
    ["Dian; Indira", "Citra Lestari", "Dian; Indira; Citra Lestari"],
    ["Dian, Indira", "Citra Lestari", "Dian, Indira, Citra Lestari"],
    ["Dian Anggraini", "Citra Lestari", "Dian Anggraini; Citra Lestari"],
    ["Dian; Indira ; ", "Citra", "Dian; Indira; Citra"],
    [null, "Citra Lestari", "Citra Lestari"],
    ["  ", "Citra Lestari", "Citra Lestari"],
    ["A Satu, B Dua", "Dr. Citra Lestari, M.T.", "A Satu, B Dua, Dr. Citra Lestari"],
    ["A Satu; B Dua", "Citra; Lestari", "A Satu; B Dua; Citra Lestari"],
  ])("%j ditambah %j", (teks, nama, harapan) => {
    expect(tambahNamaKeTeks(teks, nama)).toBe(harapan);
  });

  it.each([
    ["Iqbal Ardimansyah", "Mochamad Iqbal Ardimansyah"],
    ["M. Iqbal Pratama", "Mochamad Iqbal Ardimansyah"],
    ["M. I. A.", "Mochamad Iqbal Ardimansyah"],
    ["R. Iqbal Ardimansyah", "Mochamad Iqbal Ardimansyah"],
    ["AL Fatih", "ALI FATIH"],
  ])("nama berbeda %j tetap ditambahi %j", (teks, nama) => {
    expect(tambahNamaKeTeks(teks, nama)).toContain(nama);
  });

  it.each([
    ["Dian Anggraini, Indira Syawanodya", "INDIRA SYAWANODYA"],
    ["Dr. Indira Syawanodya, M.Kom.; Dian", "Indira Syawanodya"],
    ["Anggraini, Dian; Budi", "Dian Anggraini"],
    ["Budi, Raditya, Muhammad", "Muhammad Raditya"],
    ["Indira Syawanodya, Dian Anggraini, M. Iqbal Ardimansyah", "MOCHAMAD IQBAL ARDIMANSYAH"],
    ["Hendriyana H, MI Ardimansyah, T Lestari", "Mochamad Iqbal Ardimansyah"],
    ["Ardimansyah, M. Iqbal; Budi", "Mochamad Iqbal Ardimansyah"],
    ["R Muhammad, D Darmawan", "RADITYA MUHAMMAD"],
    ["K Santosa, AI Septiana", "ASYIFA IMANDA SEPTIANA"],
    ["Mochamad Iqbal Ardimansyah", "M. Iqbal Ardimansyah"],
    ["Dian", ""],
    ["Dian", null],
  ])("tidak mengubah %j untuk %j", (teks, nama) => {
    expect(tambahNamaKeTeks(teks, nama)).toBeNull();
  });
});
