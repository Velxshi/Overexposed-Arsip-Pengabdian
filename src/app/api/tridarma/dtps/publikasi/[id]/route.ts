import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { parsePatchPublikasiDtpsPayload } from "@/lib/dtps";
import {
  requireDtpsWriter,
  ubahKategoriDtpsPublikasi,
} from "@/lib/dtps-data";
import { parseTridarmaIdParam, parseTridarmaJsonBody } from "@/lib/tridarma";
import type { KonteksRute } from "@/lib/tridarma-baca";

export async function PATCH(request: NextRequest, { params }: KonteksRute) {
  const auth = await requireDtpsWriter();
  if (!auth.ok) return auth.response;

  const id = parseTridarmaIdParam((await params).id);
  if (id === null) {
    return NextResponse.json(
      { message: "ID publikasi tidak valid." },
      { status: 400 },
    );
  }

  const jsonBody = await parseTridarmaJsonBody(request);
  if (!jsonBody.ok) return jsonBody.response;

  const parsed = parsePatchPublikasiDtpsPayload(jsonBody.data);
  if (!parsed.ok) {
    return NextResponse.json({ message: parsed.message }, { status: 400 });
  }

  try {
    const hasil = await ubahKategoriDtpsPublikasi({
      id,
      patch: parsed.value,
      session: auth.session,
    });
    return NextResponse.json(hasil.body, { status: hasil.status });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json(
        { message: "Publikasi tidak ditemukan." },
        { status: 404 },
      );
    }
    console.error("PATCH /api/tridarma/dtps/publikasi/[id]:", error);
    return NextResponse.json(
      { message: "Gagal memperbarui kategori DTPS publikasi." },
      { status: 500 },
    );
  }
}
