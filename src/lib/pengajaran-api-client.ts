import { NextRequest } from "next/server";
import { GET as getKelasListRoute } from "@/app/api/tridarma/pengajaran/kelas/route";
import { GET as getKelasDetailRoute } from "@/app/api/tridarma/pengajaran/kelas/[id]/route";
import { GET as getMatkulListRoute } from "@/app/api/tridarma/pengajaran/matkul/route";
import { GET as getBerkasDetailRoute } from "@/app/api/tridarma/pengajaran/berkas_pengajaran/[id]/route";

/**
 * Pemanggil Route Handler resmi `/api/tridarma/pengajaran/*` untuk Server Components,
 * pola yang sama dengan `tridarma-api-client.ts`. Hak akses (PRD 5.4) tetap diputuskan oleh route handler.
 */

const INTERNAL_ORIGIN = "http://localhost";

function buildNextRequest(
  pathname: string,
  params?: Record<string, string | number | undefined>,
): NextRequest {
  const url = new URL(pathname, INTERNAL_ORIGIN);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && String(v).trim() !== "") {
        url.searchParams.set(k, String(v).trim());
      }
    }
  }
  return new NextRequest(url);
}

import type { JenisBerkas, Semester } from "@/lib/pengajaran-config";

export type { JenisBerkas, Semester };

export interface ApiMatkul {
  id: number;
  kode: string;
  nama: string;
  sks: number;
  jumlah_kelas?: number;
}

export interface ApiKelasItem {
  id: number;
  matkul_id: number;
  dosen_id: number;
  tahun_ajaran: string;
  semester: Semester;
  created_at: string;
  matkul: { id: number; kode: string; nama: string; sks: number };
  dosen: { id: number; nama: string | null; sinta_id: string | null };
  jumlah_berkas: number;
}

export interface ApiBerkas {
  id: number;
  kelas_id: number;
  jenis: JenisBerkas;
  judul: string | null;
  link: string;
  keterangan: string | null;
  created_at: string;
  updated_at?: string;
}

export interface ApiKelasDetail
  extends Omit<ApiKelasItem, "jumlah_berkas" | "created_at"> {
  created_at: string;
  berkas: ApiBerkas[];
}

export interface ApiBerkasDetail extends ApiBerkas {
  kelas: {
    id: number;
    matkul_id: number;
    dosen_id: number;
    tahun_ajaran: string;
    semester: Semester;
    matkul: { id: number; kode: string; nama: string };
  };
}

export async function apiGetKelasList(
  params: {
    dosen_id?: number;
    matkul_id?: number;
    tahun_ajaran?: string;
    semester?: string;
  } = {},
): Promise<ApiKelasItem[] | null> {
  const req = buildNextRequest("/api/tridarma/pengajaran/kelas", params);
  const res = await getKelasListRoute(req);
  if (!res.ok) return null;
  const body = (await res.json()) as { items?: ApiKelasItem[] };
  return body.items ?? [];
}

export async function apiGetKelasDetail(
  id: number,
): Promise<ApiKelasDetail | null> {
  const req = buildNextRequest(`/api/tridarma/pengajaran/kelas/${id}`);
  const res = await getKelasDetailRoute(req, {
    params: Promise.resolve({ id: String(id) }),
  });
  if (!res.ok) return null;
  const body = (await res.json()) as { data?: ApiKelasDetail };
  return body.data ?? null;
}

export async function apiGetMatkulList(q?: string): Promise<ApiMatkul[] | null> {
  const req = buildNextRequest("/api/tridarma/pengajaran/matkul", { q });
  const res = await getMatkulListRoute(req);
  if (!res.ok) return null;
  const body = (await res.json()) as { items?: ApiMatkul[] };
  return body.items ?? [];
}

export async function apiGetBerkasDetail(
  id: number,
): Promise<ApiBerkasDetail | null> {
  const req = buildNextRequest(`/api/tridarma/pengajaran/berkas_pengajaran/${id}`);
  const res = await getBerkasDetailRoute(req, {
    params: Promise.resolve({ id: String(id) }),
  });
  if (!res.ok) return null;
  const body = (await res.json()) as { data?: ApiBerkasDetail };
  return body.data ?? null;
}
