import { NextRequest } from "next/server";
import { GET as getBukuListRoute } from "@/app/api/tridarma/buku/route";
import { GET as getBukuDetailRoute } from "@/app/api/tridarma/buku/[id]/route";
import { GET as getDosenListRoute } from "@/app/api/tridarma/dosen/route";
import { GET as getDosenDetailRoute } from "@/app/api/tridarma/dosen/[id]/route";
import { GET as getIprsListRoute } from "@/app/api/tridarma/iprs/route";
import { GET as getIprsDetailRoute } from "@/app/api/tridarma/iprs/[id]/route";
import { GET as getKegiatanListRoute } from "@/app/api/tridarma/kegiatan/route";
import { GET as getKegiatanDetailRoute } from "@/app/api/tridarma/kegiatan/[id]/route";
import { GET as getOpsiRoute } from "@/app/api/tridarma/opsi/route";
import { GET as getPublikasiListRoute } from "@/app/api/tridarma/publikasi/route";
import { GET as getPublikasiDetailRoute } from "@/app/api/tridarma/publikasi/[id]/route";
import { kategoriStatus } from "@/lib/hki-config";

/**
 * Helper pemanggil Route Handler resmi `/api/tridarma/*` untuk Server Components.
 * Semua pembacaan data Tridharma di halaman Server Component wajib melewati route handler
 * `/api/tridarma/*` agar validasi filter, format respons, dan perhitungan `bisa_diubah`
 * 100% mengikuti kontrak API resmi.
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

export interface ApiPagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ApiOpsiItem {
  value: string;
  label: string;
}

export interface ApiDosenRingkas {
  id: number;
  nama: string | null;
}

export interface ApiDosenItem {
  id: number;
  sinta_id: string | null;
  nama: string | null;
  afiliasi: string | null;
  departemen: string | null;
  sync_status: string;
  last_synced_at: string | null;
}

export interface ApiDosenDetail extends ApiDosenItem {
  skor: Array<{ label: string; nilai: number }>;
  metrik: Array<{
    label: string;
    scopus: number;
    gscholar: number;
    wos: number;
  }>;
}

export interface ApiPublikasiItem {
  id: number;
  judul: string;
  tahun: number | null;
  penulis: string | null;
  jurnal: string | null;
  sitasi: number;
  link: string | null;
  kuartil: string | null;
  jenis: string | null;
  penerbit: string | null;
  doi: string | null;
  akreditasi: string | null;
  sumber: "sinta" | "manual";
  dosen: ApiDosenRingkas[];
  sumber_artikel: string[];
  bisa_diubah: boolean;
  /** Hanya ada di detail (PRD 5.9). */
  tautan?: Array<{ source: string; link_sumber: string | null }>;
}

export interface ApiKegiatanPeserta {
  nama: string;
  peran: "ketua" | "anggota";
  dosen_id: number | null;
}

export interface ApiKegiatanItem {
  id: number;
  jenis: "penelitian" | "pengabdian";
  judul: string;
  tahun: number | null;
  skema: string | null;
  dana_nominal: number;
  sumber_dana: string | null;
  sumber: "sinta" | "manual";
  peserta: ApiKegiatanPeserta[];
  bisa_diubah: boolean;
}

export interface ApiIprsItem {
  id: number;
  judul: string;
  jenis: string | null;
  tahun: number | null;
  nomor_permohonan: string | null;
  status: string | null;
  pemegang: string | null;
  inventor: string | null;
  sumber: "sinta" | "manual";
  dosen: ApiDosenRingkas[];
  bisa_diubah: boolean;
}

export interface ApiBukuItem {
  id: number;
  judul: string;
  kategori: string | null;
  penulis: string | null;
  penerbit: string | null;
  tahun: number | null;
  tempat_terbit: string | null;
  isbn: string | null;
  sumber: "sinta" | "manual";
  dosen: ApiDosenRingkas[];
  bisa_diubah: boolean;
}

export const TRIDARMA_PAGE_SIZE = 5;

export function formatRupiah(n: number): string {
  return n > 0 ? `Rp ${n.toLocaleString("id-ID")}` : "-";
}

export function semesterSekarang(now = new Date()): string {
  const bulan = now.getMonth() + 1;
  const tahun = now.getFullYear();
  if (bulan >= 8) return `Semester Ganjil ${tahun}/${tahun + 1}`;
  if (bulan === 1) return `Semester Ganjil ${tahun - 1}/${tahun}`;
  return `Semester Genap ${tahun - 1}/${tahun}`;
}

/* ---------- Pemanggil GET /api/tridarma/dosen ---------- */

export async function apiGetDaftarDosen(): Promise<ApiDosenItem[]> {
  const req = buildNextRequest("/api/tridarma/dosen", { pageSize: 200 });
  const res = await getDosenListRoute(req);
  if (!res.ok) return [];
  const body = (await res.json()) as { items?: ApiDosenItem[] };
  return (body.items ?? []).filter((d) => d.nama !== null);
}

export async function apiGetProfilDosen(
  id: number,
): Promise<ApiDosenDetail | null> {
  const req = buildNextRequest(`/api/tridarma/dosen/${id}`);
  const res = await getDosenDetailRoute(req, {
    params: Promise.resolve({ id: String(id) }),
  });
  if (!res.ok) return null;
  const body = (await res.json()) as { data?: ApiDosenDetail };
  return body.data ?? null;
}

/* ---------- Pemanggil GET /api/tridarma/opsi ---------- */

export async function apiGetOpsi(params: {
  untuk: "publikasi" | "kegiatan" | "iprs" | "buku";
  dosen_id?: number;
  jenis?: "penelitian" | "pengabdian";
  skip?: boolean;
}): Promise<Record<string, ApiOpsiItem[]>> {
  if (params.skip) return {};
  const { skip, ...query } = params;
  void skip;
  const req = buildNextRequest("/api/tridarma/opsi", query);
  const res = await getOpsiRoute(req);
  if (!res.ok) return {};
  const body = (await res.json()) as {
    data?: Record<string, ApiOpsiItem[]>;
  };
  return body.data ?? {};
}

/* ---------- Pemanggil GET /api/tridarma/publikasi ---------- */

export async function apiGetPublikasiList(params: {
  dosen_id?: number;
  tahun?: number;
  akreditasi?: string;
  sumber_artikel?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ items: ApiPublikasiItem[]; pagination: ApiPagination }> {
  const pageSize = params.pageSize ?? TRIDARMA_PAGE_SIZE;
  const req = buildNextRequest("/api/tridarma/publikasi", {
    ...params,
    pageSize,
  });
  const res = await getPublikasiListRoute(req);
  if (!res.ok) {
    return {
      items: [],
      pagination: { page: 1, pageSize, total: 0, totalPages: 1 },
    };
  }
  return (await res.json()) as {
    items: ApiPublikasiItem[];
    pagination: ApiPagination;
  };
}

export async function apiGetPublikasiDetail(
  id: number,
): Promise<ApiPublikasiItem | null> {
  const req = buildNextRequest(`/api/tridarma/publikasi/${id}`);
  const res = await getPublikasiDetailRoute(req, {
    params: Promise.resolve({ id: String(id) }),
  });
  if (!res.ok) return null;
  const body = (await res.json()) as { data?: ApiPublikasiItem };
  return body.data ?? null;
}

/* ---------- Pemanggil GET /api/tridarma/kegiatan ---------- */

export async function apiGetKegiatanList(params: {
  jenis: "penelitian" | "pengabdian";
  dosen_id?: number;
  tahun?: number;
  skema?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ items: ApiKegiatanItem[]; pagination: ApiPagination }> {
  const pageSize = params.pageSize ?? TRIDARMA_PAGE_SIZE;
  const req = buildNextRequest("/api/tridarma/kegiatan", {
    ...params,
    pageSize,
  });
  const res = await getKegiatanListRoute(req);
  if (!res.ok) {
    return {
      items: [],
      pagination: { page: 1, pageSize, total: 0, totalPages: 1 },
    };
  }
  return (await res.json()) as {
    items: ApiKegiatanItem[];
    pagination: ApiPagination;
  };
}

export async function apiGetKegiatanDetail(
  id: number,
): Promise<ApiKegiatanItem | null> {
  const req = buildNextRequest(`/api/tridarma/kegiatan/${id}`);
  const res = await getKegiatanDetailRoute(req, {
    params: Promise.resolve({ id: String(id) }),
  });
  if (!res.ok) return null;
  const body = (await res.json()) as { data?: ApiKegiatanItem };
  return body.data ?? null;
}

/* ---------- Pemanggil GET /api/tridarma/iprs ---------- */

export async function apiGetIprsList(params: {
  dosen_id?: number;
  tahun?: number;
  status?: string;
  jenis?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ items: ApiIprsItem[]; pagination: ApiPagination }> {
  const pageSize = params.pageSize ?? TRIDARMA_PAGE_SIZE;
  const req = buildNextRequest("/api/tridarma/iprs", {
    ...params,
    pageSize,
  });
  const res = await getIprsListRoute(req);
  if (!res.ok) {
    return {
      items: [],
      pagination: { page: 1, pageSize, total: 0, totalPages: 1 },
    };
  }
  return (await res.json()) as {
    items: ApiIprsItem[];
    pagination: ApiPagination;
  };
}

export async function apiGetIprsDetail(
  id: number,
): Promise<ApiIprsItem | null> {
  const req = buildNextRequest(`/api/tridarma/iprs/${id}`);
  const res = await getIprsDetailRoute(req, {
    params: Promise.resolve({ id: String(id) }),
  });
  if (!res.ok) return null;
  const body = (await res.json()) as { data?: ApiIprsItem };
  return body.data ?? null;
}

/* ---------- Pemanggil GET /api/tridarma/buku ---------- */

export async function apiGetBukuList(params: {
  dosen_id?: number;
  tahun?: number;
  kategori?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ items: ApiBukuItem[]; pagination: ApiPagination }> {
  const pageSize = params.pageSize ?? TRIDARMA_PAGE_SIZE;
  const req = buildNextRequest("/api/tridarma/buku", {
    ...params,
    pageSize,
  });
  const res = await getBukuListRoute(req);
  if (!res.ok) {
    return {
      items: [],
      pagination: { page: 1, pageSize, total: 0, totalPages: 1 },
    };
  }
  return (await res.json()) as {
    items: ApiBukuItem[];
    pagination: ApiPagination;
  };
}

export async function apiGetBukuDetail(
  id: number,
): Promise<ApiBukuItem | null> {
  const req = buildNextRequest(`/api/tridarma/buku/${id}`);
  const res = await getBukuDetailRoute(req, {
    params: Promise.resolve({ id: String(id) }),
  });
  if (!res.ok) return null;
  const body = (await res.json()) as { data?: ApiBukuItem };
  return body.data ?? null;
}

/* ---------- Agregasi Grafik & Dashboard lewat Endpoint /api/tridarma/* ---------- */

export function hitungGrafikPerTahun(
  items: Array<{ tahun: number | null }>,
): Array<{ tahun: number; jumlah: number }> {
  const counts = new Map<number, number>();
  for (const item of items) {
    if (item.tahun !== null) {
      counts.set(item.tahun, (counts.get(item.tahun) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort(([a], [b]) => a - b)
    .map(([tahun, jumlah]) => ({ tahun, jumlah }));
}

export function hitungDisetujuiIprs(
  items: Array<{ status: string | null }>,
): number {
  return items.filter((item) => kategoriStatus(item.status) === "disetujui")
    .length;
}

export type DashboardAktivitas = {
  judul: string;
  detail: string | null;
  kategori: "Penelitian" | "Pengabdian" | "Buku";
  tahun: number | null;
};

export async function apiGetTridharmaDashboard(dosenId?: number) {
  const personal = dosenId !== undefined;

  const [
    penelitianRes,
    pengabdianRes,
    iprsRes,
    publikasiRes,
    q1Res,
    q2Res,
    bukuRes,
  ] = await Promise.all([
    apiGetKegiatanList({
      jenis: "penelitian",
      dosen_id: dosenId,
      page: 1,
      pageSize: 5,
    }),
    apiGetKegiatanList({
      jenis: "pengabdian",
      dosen_id: dosenId,
      page: 1,
      pageSize: 5,
    }),
    apiGetIprsList({ dosen_id: dosenId, page: 1, pageSize: 1 }),
    apiGetPublikasiList({ dosen_id: dosenId, page: 1, pageSize: 1 }),
    apiGetPublikasiList({
      dosen_id: dosenId,
      akreditasi: "Q1",
      page: 1,
      pageSize: 1,
    }),
    apiGetPublikasiList({
      dosen_id: dosenId,
      akreditasi: "Q2",
      page: 1,
      pageSize: 1,
    }),
    apiGetBukuList({ dosen_id: dosenId, page: 1, pageSize: 5 }),
  ]);

  const aktivitas: DashboardAktivitas[] = [
    ...penelitianRes.items.map((k) => ({
      judul: k.judul,
      detail: personal
        ? k.skema
          ? `Skema: ${k.skema}`
          : null
        : `Tim: ${
            k.peserta
              .slice(0, 2)
              .map((p) => p.nama)
              .join(", ") || "-"
          }`,
      kategori: "Penelitian" as const,
      tahun: k.tahun,
    })),
    ...pengabdianRes.items.map((k) => ({
      judul: k.judul,
      detail: personal
        ? k.sumber_dana
          ? `Sumber Dana: ${k.sumber_dana}`
          : null
        : `Tim: ${
            k.peserta
              .slice(0, 2)
              .map((p) => p.nama)
              .join(", ") || "-"
          }`,
      kategori: "Pengabdian" as const,
      tahun: k.tahun,
    })),
    ...bukuRes.items.map((b) => ({
      judul: b.judul,
      detail: personal
        ? b.isbn
          ? `ISBN: ${b.isbn}`
          : null
        : `Penulis: ${b.penulis || "-"}`,
      kategori: "Buku" as const,
      tahun: b.tahun,
    })),
  ]
    .sort((a, b) => (b.tahun ?? 0) - (a.tahun ?? 0))
    .slice(0, 5);

  return {
    penelitian: penelitianRes.pagination.total,
    pengabdian: pengabdianRes.pagination.total,
    iprs: iprsRes.pagination.total,
    publikasi: publikasiRes.pagination.total,
    publikasiQ12: q1Res.pagination.total + q2Res.pagination.total,
    buku: bukuRes.pagination.total,
    aktivitas,
  };
}
