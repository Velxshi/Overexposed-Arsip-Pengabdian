import { describe, expect, it } from "vitest";
import { pilihSerupa } from "@/lib/serupa";

const baris = (id: number, judul: string, nomor: string | null) => ({ id, judul, nomor });
const pilih = (calon: ReturnType<typeof baris>[], judul: string, nomor: string | null) =>
  pilihSerupa(calon, judul, nomor, (b) => b.nomor)?.id ?? null;

describe("pilihSerupa", () => {
  it("nomor baru kosong, data lama bernomor: cocok, judul tanpa melihat huruf dan tanda baca", () => {
    expect(pilih([baris(1, "Aplikasi: Penilaian!", "EC001")], "aplikasi penilaian", null)).toBe(1);
  });

  it("nomor baru terisi, data lama tanpa nomor: cocok", () => {
    expect(pilih([baris(1, "Aplikasi", null)], "Aplikasi", "EC001")).toBe(1);
    expect(pilih([baris(1, "Aplikasi", "  ")], "Aplikasi", "EC001")).toBe(1);
  });

  it("dua-duanya bernomor: tidak cocok, karena nomor yang beda berarti data berbeda", () => {
    expect(pilih([baris(1, "Aplikasi", "EC001")], "Aplikasi", "EC002")).toBeNull();
  });

  it("lebih dari satu yang cocok: tidak dipilih", () => {
    expect(pilih([baris(1, "Aplikasi", "EC001"), baris(2, "Aplikasi", "EC002")], "Aplikasi", null)).toBeNull();
  });

  it("hanya yang tanpa nomor dihitung saat nomor baru terisi", () => {
    expect(pilih([baris(1, "Aplikasi", "EC001"), baris(2, "Aplikasi", null)], "Aplikasi", "EC009")).toBe(2);
  });

  it("judul beda: tidak cocok", () => {
    expect(pilih([baris(1, "Aplikasi Lain", null)], "Aplikasi", null)).toBeNull();
  });
});
