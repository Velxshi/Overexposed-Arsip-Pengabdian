import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { parsePatchKegiatanDtpsPayload } from "@/lib/dtps";
import {
  requireDtpsWriter,
  ubahKategoriDtpsKegiatan,
} from "@/lib/dtps-data";
import { parseTridarmaIdParam, parseTridarmaJsonBody } from "@/lib/tridarma";
import type { KonteksRute } from "@/lib/tridarma-baca";

export async function PATCH(request: NextRequest, { params }: KonteksRute) {
  const auth = await requireDtpsWriter();
  if (!auth.ok) return auth.response;

  const id = parseTridarmaIdParam((await params).id);
  if (id === null) {
    return NextResponse.json(
      { message: "ID kegiatan tidak valid." },
      { status: 400 },
    );
  }

  const jsonBody = await parseTridarmaJsonBody(request);
  if (!jsonBody.ok) return jsonBody.response;

  const parsed = parsePatchKegiatanDtpsPayload(jsonBody.data);
  if (!parsed.ok) {
    return NextResponse.json({ message: parsed.message }, { status: 400 });
  }

  try {
    const hasil = await ubahKategoriDtpsKegiatan({
      id,
      sumberPembiayaanDtps: parsed.value.sumber_pembiayaan_dtps,
      session: auth.session,
    });
    return NextResponse.json(hasil.body, { status: hasil.status });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json(
        { message: "Kegiatan tidak ditemukan." },
        { status: 404 },
      );
    }
    console.error("PATCH /api/tridarma/dtps/kegiatan/[id]:", error);
    return NextResponse.json(
      { message: "Gagal memperbarui kategori DTPS kegiatan." },
      { status: 500 },
    );
  }
}
