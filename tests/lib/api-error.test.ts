import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import {
  ApiError,
  apiError,
  apiErrorResponse,
  handleApiError,
  parseApiJsonBody,
  resolveApiErrorKind,
  resolveApiErrorMessage,
} from "@/lib/api-error";

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("resolveApiErrorKind dan resolveApiErrorMessage", () => {
  it.each([
    [400, "BAD_REQUEST", "Permintaan tidak valid."],
    [401, "UNAUTHORIZED", "Silakan login terlebih dahulu."],
    [403, "FORBIDDEN", "Anda tidak memiliki izin untuk mengakses resource ini."],
    [404, "NOT_FOUND", "Data tidak ditemukan."],
    [405, "METHOD_NOT_ALLOWED", "Metode HTTP tidak diizinkan."],
    [409, "CONFLICT", "Data sudah ada atau sedang digunakan."],
    [422, "UNPROCESSABLE_ENTITY", "Data tidak dapat diproses."],
    [429, "TOO_MANY_REQUESTS", "Terlalu banyak permintaan. Silakan coba lagi sebentar."],
    [500, "INTERNAL_ERROR", "Terjadi kesalahan pada server."],
    [502, "BAD_GATEWAY", "Respons layanan eksternal tidak valid."],
    [503, "SERVICE_UNAVAILABLE", "Layanan sedang tidak tersedia, coba lagi sebentar."],
    [418, "BAD_REQUEST", "Permintaan tidak dapat diproses."],
    [504, "INTERNAL_ERROR", "Terjadi kesalahan pada server."],
  ])("status %i menghasilkan kind %s dan pesan default dinamis", (status, kind, message) => {
    expect(resolveApiErrorKind(status)).toBe(kind);
    expect(resolveApiErrorMessage(status)).toBe(message);
  });

  it("membentuk pesan dinamis berdasarkan konteks field, resource, atau action", () => {
    expect(resolveApiErrorMessage(400, { field: "ID arsip" })).toBe(
      "ID arsip tidak valid.",
    );
    expect(resolveApiErrorMessage(400, { resource: "arsip" })).toBe(
      "Data arsip yang dikirim tidak valid.",
    );
    expect(resolveApiErrorMessage(403, { action: "mengelola arsip" })).toBe(
      "Anda tidak memiliki izin untuk mengelola arsip.",
    );
    expect(resolveApiErrorMessage(403, { resource: "data DTPS" })).toBe(
      "Anda tidak memiliki izin untuk mengakses data DTPS.",
    );
    expect(resolveApiErrorMessage(404, { resource: "mata kuliah" })).toBe(
      "Mata kuliah tidak ditemukan.",
    );
    expect(resolveApiErrorMessage(409, { resource: "kategori" })).toBe(
      "Kategori sudah ada atau sedang digunakan.",
    );
    expect(resolveApiErrorMessage(422, { resource: "publikasi" })).toBe(
      "Data publikasi tidak dapat diproses.",
    );
    expect(resolveApiErrorMessage(500, { action: "mengambil arsip" })).toBe(
      "Gagal mengambil arsip.",
    );
    expect(resolveApiErrorMessage(500, { resource: "sinkronisasi" })).toBe(
      "Gagal memproses sinkronisasi.",
    );
    expect(resolveApiErrorMessage(502, { resource: "crawler" })).toBe(
      "Respons layanan crawler tidak valid.",
    );
    expect(resolveApiErrorMessage(503, { resource: "crawler" })).toBe(
      "Layanan crawler belum merespons, coba lagi sebentar.",
    );
  });

  it("memprioritaskan pesan eksplisit dan kembali ke default jika string kosong", () => {
    expect(resolveApiErrorMessage(409, "Nomor arsip sudah dipakai.")).toBe(
      "Nomor arsip sudah dipakai.",
    );
    expect(resolveApiErrorMessage(404, "   ")).toBe("Data tidak ditemukan.");
  });
});

describe("ApiError dan apiError helper", () => {
  it("menyediakan factory untuk seluruh jenis status HTTP umum", async () => {
    const daftar = [
      [ApiError.badRequest({ field: "Parameter tahun" }), 400, "BAD_REQUEST", "Parameter tahun tidak valid."],
      [ApiError.unauthorized(), 401, "UNAUTHORIZED", "Silakan login terlebih dahulu."],
      [ApiError.forbidden({ action: "memvalidasi arsip" }), 403, "FORBIDDEN", "Anda tidak memiliki izin untuk memvalidasi arsip."],
      [ApiError.notFound({ resource: "arsip" }), 404, "NOT_FOUND", "Arsip tidak ditemukan."],
      [ApiError.methodNotAllowed(), 405, "METHOD_NOT_ALLOWED", "Metode HTTP tidak diizinkan."],
      [ApiError.conflict("Kode kategori sudah dipakai."), 409, "CONFLICT", "Kode kategori sudah dipakai."],
      [ApiError.unprocessable(), 422, "UNPROCESSABLE_ENTITY", "Data tidak dapat diproses."],
      [ApiError.tooManyRequests(), 429, "TOO_MANY_REQUESTS", "Terlalu banyak permintaan. Silakan coba lagi sebentar."],
      [ApiError.internal({ action: "menyimpan data" }), 500, "INTERNAL_ERROR", "Gagal menyimpan data."],
      [ApiError.badGateway(), 502, "BAD_GATEWAY", "Respons layanan eksternal tidak valid."],
      [ApiError.serviceUnavailable(), 503, "SERVICE_UNAVAILABLE", "Layanan sedang tidak tersedia, coba lagi sebentar."],
    ] as const;

    for (const [err, status, kind, message] of daftar) {
      expect(err.status).toBe(status);
      expect(err.kind).toBe(kind);
      expect(err.message).toBe(message);
      const res = apiErrorResponse(err);
      expect(res.status).toBe(status);
      expect(await res.json()).toEqual({ message });
    }
  });

  it("mendukung field tambahan (extra) dan penggabungan header", async () => {
    const res = apiError.unauthorized(undefined, {
      headers: { "Cache-Control": "no-store" },
      extra: { authenticated: false },
    });

    expect(res.status).toBe(401);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({
      authenticated: false,
      message: "Silakan login terlebih dahulu.",
    });
  });
});

describe("parseApiJsonBody", () => {
  it("mengembalikan data saat body JSON valid", async () => {
    const req = new NextRequest("http://localhost/api/uji", {
      method: "POST",
      body: JSON.stringify({ judul: "Uji" }),
      headers: { "content-type": "application/json" },
    });

    const hasil = await parseApiJsonBody(req);
    expect(hasil.ok).toBe(true);
    if (hasil.ok) {
      expect(hasil.data).toEqual({ judul: "Uji" });
    }
  });

  it("mengembalikan respons 400 dengan pesan dan header kustom saat JSON rusak", async () => {
    const req = new NextRequest("http://localhost/api/uji", {
      method: "POST",
      body: "{ rusak",
      headers: { "content-type": "application/json" },
    });

    const hasil = await parseApiJsonBody(req, {
      message: "Body harus berupa JSON.",
      headers: { "Cache-Control": "no-store" },
    });

    expect(hasil.ok).toBe(false);
    if (!hasil.ok) {
      expect(hasil.response.status).toBe(400);
      expect(hasil.response.headers.get("cache-control")).toBe("no-store");
      expect(await hasil.response.json()).toEqual({
        message: "Body harus berupa JSON.",
      });
    }
  });
});

describe("handleApiError", () => {
  it("meneruskan NextResponse atau Response apa adanya", async () => {
    const asli = NextResponse.json({ message: "Sudah dibentuk." }, { status: 403 });
    expect(handleApiError(asli)).toBe(asli);

    const std = new Response(JSON.stringify({ message: "Dari Response" }), {
      status: 429,
      headers: { "content-type": "application/json" },
    });
    const hasil = handleApiError(std);
    expect(hasil.status).toBe(429);
    expect(await hasil.json()).toEqual({ message: "Dari Response" });
  });

  it("menangani ApiError 4xx tanpa mencatat console.error, dan mencatat untuk 5xx", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    const res403 = handleApiError(
      ApiError.forbidden({ action: "menghapus kelas ini" }),
      { logLabel: "DELETE Kelas" },
    );
    expect(res403.status).toBe(403);
    expect(await res403.json()).toEqual({
      message: "Anda tidak memiliki izin untuk menghapus kelas ini.",
    });
    expect(spy).not.toHaveBeenCalled();

    const res500 = handleApiError(
      ApiError.internal("Konfigurasi server belum lengkap."),
      { logLabel: "GET Health" },
    );
    expect(res500.status).toBe(500);
    expect(await res500.json()).toEqual({
      message: "Konfigurasi server belum lengkap.",
    });
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("mengubah SyntaxError menjadi 400 Bad Request", async () => {
    const res = handleApiError(new SyntaxError("Unexpected token"));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      message: "Body request harus berupa JSON yang valid.",
    });
  });

  it("memetakan kode galat Prisma secara dinamis maupun lewat override per route", async () => {
    const buatPrismaErr = (code: string) =>
      new Prisma.PrismaClientKnownRequestError("galat prisma", {
        code,
        clientVersion: "uji",
      });

    const p2002Default = handleApiError(buatPrismaErr("P2002"), {
      context: { resource: "mata kuliah" },
    });
    expect(p2002Default.status).toBe(409);
    expect(await p2002Default.json()).toEqual({
      message: "Mata kuliah sudah terdaftar.",
    });

    const p2025Contextual = handleApiError(buatPrismaErr("P2025"), {
      context: { resource: "arsip" },
    });
    expect(p2025Contextual.status).toBe(404);
    expect(await p2025Contextual.json()).toEqual({
      message: "Arsip tidak ditemukan.",
    });

    const p2003Default = handleApiError(buatPrismaErr("P2003"), {
      context: { resource: "kategori" },
    });
    expect(p2003Default.status).toBe(409);
    expect(await p2003Default.json()).toEqual({
      message: "Kategori tidak dapat diproses karena masih digunakan oleh data lain.",
    });

    const p2003CustomStatus = handleApiError(buatPrismaErr("P2003"), {
      prisma: {
        P2003: { status: 400, message: "Kategori tidak ditemukan." },
      },
    });
    expect(p2003CustomStatus.status).toBe(400);
    expect(await p2003CustomStatus.json()).toEqual({
      message: "Kategori tidak ditemukan.",
    });

    const p2000 = handleApiError(buatPrismaErr("P2000"));
    expect(p2000.status).toBe(400);
  });

  it("mengubah PrismaClientValidationError menjadi 400 tanpa membocorkan query internal", async () => {
    const valErr = new Error("Invalid `prisma.arsip.findMany()` invocation");
    valErr.name = "PrismaClientValidationError";

    const res = handleApiError(valErr);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body).toEqual({
      message: "Format parameter atau data permintaan tidak valid.",
    });
  });

  it("menyembunyikan detail sensitif pada galat tak terduga (500) dan mencatat log server", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const secretErr = new Error("FATAL: password authentication failed for postgres://rahasia");

    const res = handleApiError(secretErr, {
      logLabel: "GET Arsip",
      context: { action: "mengambil arsip" },
      headers: { "Cache-Control": "no-store" },
    });

    expect(res.status).toBe(500);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = await res.json();
    expect(body).toEqual({ message: "Gagal mengambil arsip." });
    expect(JSON.stringify(body)).not.toContain("rahasia");
    expect(spy).toHaveBeenCalledWith("GET Arsip:", secretErr);
  });
});
