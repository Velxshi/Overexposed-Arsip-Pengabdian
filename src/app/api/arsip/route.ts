import { NextRequest, NextResponse } from "next/server";
import { ApiError, apiError, handleApiError } from "@/lib/api-error";
import { db } from "@/lib/db";
import { ARSIP_DETAIL_SELECT, findKategoriForArsip, isNomorArsipTaken, isNomorSuratTaken, listArsipFromView, parseArsipJsonBody, parseArsipListFilters, parseArsipPayload, requireArsipManager, requireArsipViewer, resolveArsipRetention } from "@/lib/arsip";
import { catatLog } from "@/lib/log-aktivitas";

export async function GET(request: NextRequest) {
  const auth = await requireArsipViewer();
  if (!auth.ok) return auth.response;

  const filterResult = parseArsipListFilters(request.nextUrl.searchParams);
  if (!filterResult.ok) {
    return apiError.badRequest(filterResult.message);
  }

  try {
    const result = await listArsipFromView(filterResult.filters);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "GET Arsip",
      context: { action: "mengambil arsip" },
    });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireArsipManager();
  if (!auth.ok) return auth.response;

  const jsonBody = await parseArsipJsonBody(request);
  if (!jsonBody.ok) return jsonBody.response;

  const parsed = parseArsipPayload(jsonBody.data);
  if (!parsed.ok) {
    return apiError.badRequest(parsed.message);
  }

  try {
    const [kategori, duplicateNomorArsip, duplicateNomorSurat] = await Promise.all([
      findKategoriForArsip(parsed.data.kategori_id),
      isNomorArsipTaken(parsed.data.nomor_arsip),
      isNomorSuratTaken(parsed.data.nomor_surat),
    ]);

    if (!kategori) {
      throw ApiError.badRequest("Kategori tidak ditemukan.");
    }

    if (duplicateNomorArsip) {
      throw ApiError.conflict("Nomor arsip sudah dipakai.");
    }

    if (duplicateNomorSurat) {
      throw ApiError.conflict("Nomor surat sudah dipakai.");
    }

    const retensi = resolveArsipRetention(parsed.data, kategori);

    const arsip = await db.arsip.create({
      data: {
        nomor_arsip: parsed.data.nomor_arsip,
        nomor_surat: parsed.data.nomor_surat,
        judul: parsed.data.judul,
        kategori_id: parsed.data.kategori_id,
        tanggal_arsip: parsed.data.tanggal_arsip,
        pencipta_unit: auth.session.name,
        retensi_aktif_tahun: retensi.retensi_aktif_tahun,
        retensi_inaktif_tahun: retensi.retensi_inaktif_tahun,
        link_berkas: parsed.data.link_berkas,
        keterangan: parsed.data.keterangan,
        status_validasi: "Pending",
        dibuat_oleh: auth.session.sub,
      },
      select: ARSIP_DETAIL_SELECT,
    });

    await catatLog({
      userId: auth.session.sub,
      userNama: auth.session.name,
      modul: "4",
      aksi: "tambah",
      objek: "arsip",
      detail: `${arsip.nomor_arsip} - ${arsip.judul}`,
    });

    return NextResponse.json({ message: "Arsip berhasil ditambahkan.", data: arsip }, { status: 201 });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "POST Arsip",
      context: { action: "menambah arsip" },
      prisma: {
        P2002: "Nomor arsip sudah dipakai.",
        P2003: { status: 400, message: "Kategori tidak ditemukan." },
      },
    });
  }
}
