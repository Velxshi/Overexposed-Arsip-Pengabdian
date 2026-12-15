import { NextRequest, NextResponse } from "next/server";
import { ApiError, apiError, handleApiError } from "@/lib/api-error";
import { db } from "@/lib/db";
import { buildKategoriWhere, isKategoriKodeTaken, KATEGORI_LIST_SELECT, KATEGORI_PUBLIC_SELECT, parseCreateKategoriPayload, parseKategoriJsonBody, requireKategoriManager, requireKategoriViewer } from "@/lib/kategori";
import { catatLog } from "@/lib/log-aktivitas";

const KATEGORI_PAGE_SIZE = 6;

export async function GET(request: NextRequest) {
  const auth = await requireKategoriViewer();
  if (!auth.ok) return auth.response;

  try {
    const params = request.nextUrl.searchParams;
    const whereResult = buildKategoriWhere(params);
    if (!whereResult.ok) {
      throw ApiError.badRequest(whereResult.message);
    }

    const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);

    const [rawItems, matchedTotal] = await Promise.all([
      db.kategori.findMany({
        where: whereResult.where,
        orderBy: { kode: "asc" },
        skip: (page - 1) * KATEGORI_PAGE_SIZE,
        take: KATEGORI_PAGE_SIZE,
        select: KATEGORI_LIST_SELECT,
      }),
      db.kategori.count({ where: whereResult.where }),
    ]);

    const items = rawItems.map(({ _count, ...kategori }) => ({
      ...kategori,
      jumlah_arsip: _count.arsip,
    }));

    return NextResponse.json(
      {
        items,
        pagination: {
          page,
          pageSize: KATEGORI_PAGE_SIZE,
          total: matchedTotal,
          totalPages: Math.max(1, Math.ceil(matchedTotal / KATEGORI_PAGE_SIZE)),
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return handleApiError(error, {
      logLabel: "GET Kategori",
      context: { action: "mengambil kategori" },
    });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireKategoriManager();
  if (!auth.ok) return auth.response;

  const jsonBody = await parseKategoriJsonBody(request);
  if (!jsonBody.ok) return jsonBody.response;

  const parsed = parseCreateKategoriPayload(jsonBody.data);
  if (!parsed.ok) {
    return apiError.badRequest(parsed.message);
  }

  try {
    if (await isKategoriKodeTaken(parsed.data.kode)) {
      throw ApiError.conflict("Kode kategori sudah dipakai.");
    }

    const kategori = await db.kategori.create({
      data: parsed.data,
      select: KATEGORI_PUBLIC_SELECT,
    });

    await catatLog({
      userId: auth.session.sub,
      userNama: auth.session.name,
      modul: "4",
      aksi: "tambah",
      objek: "kategori",
      detail: `${kategori.kode} - ${kategori.nama}`,
    });

    return NextResponse.json({ message: "Kategori berhasil ditambahkan.", data: kategori }, { status: 201 });
  } catch (error) {
    return handleApiError(error, {
      logLabel: "POST Kategori",
      context: { action: "menambah kategori" },
      prisma: { P2002: "Kode kategori sudah dipakai." },
    });
  }
}
