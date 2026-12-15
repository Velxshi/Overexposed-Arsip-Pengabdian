import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-error";
import { cekHealthCrawler } from "@/lib/crawler-client";
import { getSinkronPermissions } from "@/lib/rbac";
import { getSession } from "@/lib/session";

export const maxDuration = 15;

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Ping warm-up ke layanan crawler di Render (PRD 8.2), diteruskan dari server. Browser tidak pernah
 * memanggil Render langsung.
 *
 * Aturan untuk front-end: panggil route ini HANYA dari halaman tombol sinkron modul 7, di background,
 * dan jangan dari halaman modul 4 atau halaman modul 7 lainnya. Layanan paket gratis tidur setelah
 * 15 menit, dan tiap ping yang masuk membangunkannya (memakai kuota jam Render).
 * Sampai route ini membalas 200, tombol sinkron nonaktif dan teks "Server sedang bersiap..." tampil.
 * Satu panggilan hanya menunggu sebentar, jadi front-end mengulanginya sampai 200.
 */
export async function GET() {
  const session = await getSession();
  if (!session) {
    return apiError.unauthorized();
  }

  if (!getSinkronPermissions(session).canSyncSelf) {
    return apiError.forbidden({ action: "menjalankan sinkron" });
  }

  const hasil = await cekHealthCrawler();
  if (hasil.ok) {
    return NextResponse.json({ status: "ok" }, { headers: NO_STORE });
  }

  if (hasil.alasan === "tidak_dikonfigurasi") {
    console.error("CRAWLER_URL atau INTERNAL_KEY belum diisi di environment server.");
    return apiError.internal("Layanan crawler belum dikonfigurasi di server.");
  }
  return apiError.serviceUnavailable(
    "Server belum merespons, coba lagi sebentar.",
    { headers: NO_STORE },
  );
}
