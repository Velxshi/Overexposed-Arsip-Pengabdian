import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  AlertCircle,
  CalendarRange,
  CheckCircle2,
  ClipboardList,
  Clock,
  Inbox,
  RotateCcw,
  Search,
} from "lucide-react";

import type {
  JenisPublikasiDtps,
  LuaranPublikasiDtps,
  PublikasiSource,
  SumberPembiayaanDtps,
} from "@/generated/prisma/client";
import DataTable, { type DataTableColumn } from "@/components/Arsip/DataTable";
import DtpsTabs, { type TabDtps } from "@/components/Tridharma/Dtps/DtpsTabs";
import {
  KategoriKegiatanDtpsControl,
  KategoriPublikasiDtpsControl,
} from "@/components/Tridharma/Dtps/KategoriDtpsSelect";
import TabelRekapDtps, {
  type BarisRekapUi,
} from "@/components/Tridharma/Dtps/TabelRekapDtps";
import {
  firstParam,
  toPositiveInt,
  tridharmaCardClass,
  TridharmaFilterBar,
  TridharmaPageHeader,
  TridharmaRowActions,
  type TridharmaSearchParams,
} from "@/components/Tridharma/TridharmaPageComponents";
import {
  DAFTAR_JENIS_PUBLIKASI_DTPS,
  DAFTAR_SUMBER_PEMBIAYAAN_DTPS,
  labelKategoriPublikasiDtps,
  labelSumberPembiayaanDtps,
  parseDtpsKegiatanFilters,
  parseDtpsPublikasiFilters,
} from "@/lib/dtps";
import {
  ambilRekapDtps,
  daftarDtpsKegiatan,
  daftarDtpsPublikasi,
} from "@/lib/dtps-data";
import { getDtpsPermissions } from "@/lib/rbac";
import { getSession } from "@/lib/session";
import { daftarDosen } from "@/lib/tridarma-data";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Rekap & Pengkategorian DTPS | Sistem Informasi RPL",
  description:
    "Rekapitulasi penelitian, pengabdian kepada masyarakat (PkM), dan publikasi ilmiah DTPS per rentang tahun TS-[n].",
};

const BASE_PATH = "/tridharma/dtps";
const ANCHOR_DAFTAR = "#daftar-dtps";
const PAGE_SIZE = 10;
const TAB_VALID: readonly TabDtps[] = [
  "penelitian",
  "publikasi_penelitian",
  "pkm",
  "publikasi_pkm",
];

const LABEL_SUMBER_ARTIKEL: Record<PublikasiSource, string> = {
  sinta_scopus: "Scopus",
  sinta_garuda: "Garuda",
  sinta_googlescholar: "Google Scholar",
  sinta_rama: "RAMA",
  manual: "Manual",
};

const formatRupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

type ItemKegiatan = Awaited<
  ReturnType<typeof daftarDtpsKegiatan>
>["items"][number];
type ItemPublikasi = Awaited<
  ReturnType<typeof daftarDtpsPublikasi>
>["items"][number];

function bacaTab(raw: string | undefined): TabDtps {
  const bersih = (raw ?? "").trim().toLowerCase();
  return TAB_VALID.find((t) => t === bersih) ?? "penelitian";
}

function labelBadgeTs(
  tahun: number | null,
  ts: number,
  maksSelisih: number,
): string | null {
  if (tahun === null) return null;
  const selisih = ts - tahun;
  if (selisih < 0 || selisih > maksSelisih) return null;
  return selisih === 0 ? "TS" : `TS-${selisih}`;
}

function buatUrlDtps(
  sp: TridharmaSearchParams,
  tab: TabDtps,
  kunciFilter: readonly string[],
  page: number,
): string {
  const query = new URLSearchParams();
  if (tab !== "penelitian") query.set("tab", tab);
  for (const k of kunciFilter) {
    const nilai = firstParam(sp[k])?.trim();
    if (nilai) query.set(k, nilai);
  }
  if (page > 1) query.set("page", String(page));
  const qs = query.toString();
  return `${BASE_PATH}${qs ? `?${qs}` : ""}${ANCHOR_DAFTAR}`;
}

function KolomTahun({ tahun, ts, maks }: { tahun: number | null; ts: number; maks: number }) {
  const badgeTs = labelBadgeTs(tahun, ts, maks);
  return (
    <div className="flex flex-col items-start gap-1">
      <span className="text-sm font-bold tabular-nums text-[var(--color-text-ink)]">
        {tahun ?? "-"}
      </span>
      {badgeTs ? (
        <span className="rounded-full bg-[var(--color-tint-secondary)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-primary-strong)]">
          {badgeTs}
        </span>
      ) : (
        <span className="text-[11px] font-medium text-[var(--color-text-muted)]">
          Di luar TS
        </span>
      )}
    </div>
  );
}

function BadgeKategoriBacaSaja({
  terisi,
  label,
}: {
  terisi: boolean;
  label: string;
}) {
  return terisi ? (
    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-success-bg)] px-2.5 py-1.5 text-xs font-semibold leading-4 text-[var(--color-success-text)]">
      <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-tint-accent)] px-2.5 py-1.5 text-xs font-semibold leading-4 text-[var(--color-warning-text)]">
      <Clock className="size-3.5 shrink-0" aria-hidden="true" />
      <span>Belum dikategorikan</span>
    </span>
  );
}

async function DtpsContent({
  searchParams,
}: {
  searchParams: Promise<TridharmaSearchParams>;
}) {
  await connection();

  const session = await getSession();
  if (!session) redirect("/login");

  const perms = getDtpsPermissions(session);
  if (!perms.canViewDtps) redirect("/akses-ditolak");

  const sp = await searchParams;
  const tab = bacaTab(firstParam(sp.tab));
  const adalahKegiatan = tab === "penelitian" || tab === "pkm";

  const rawQ = firstParam(sp.q)?.trim() ?? "";
  const rawStatus = firstParam(sp.status_kategori)?.trim() ?? "";
  const rawRentangTs = firstParam(sp.rentang_ts)?.trim() ?? "";
  const rawDosenId = firstParam(sp.dosen_id)?.trim() ?? "";
  const rawKategoriKegiatan =
    firstParam(sp.sumber_pembiayaan_dtps)?.trim() ?? "";
  const rawJenisPublikasi = firstParam(sp.jenis_publikasi_dtps)?.trim() ?? "";
  const pageParam = toPositiveInt(firstParam(sp.page)) ?? 1;

  const queryParams = new URLSearchParams();
  if (rawQ) queryParams.set("q", rawQ);
  if (rawStatus) queryParams.set("status_kategori", rawStatus);
  if (rawRentangTs) queryParams.set("rentang_ts", rawRentangTs);
  if (rawDosenId) queryParams.set("dosen_id", rawDosenId);
  queryParams.set("page", String(pageParam));
  queryParams.set("pageSize", String(PAGE_SIZE));

  if (adalahKegiatan) {
    queryParams.set("jenis", tab === "penelitian" ? "penelitian" : "pengabdian");
    if (rawKategoriKegiatan) {
      queryParams.set("sumber_pembiayaan_dtps", rawKategoriKegiatan);
    }
  } else {
    const luaranTab: LuaranPublikasiDtps =
      tab === "publikasi_penelitian" ? "penelitian" : "pkm";
    queryParams.set("luaran_dtps", luaranTab);
    queryParams.set("sertakan_belum", "true");
    if (rawJenisPublikasi) {
      queryParams.set("jenis_publikasi_dtps", rawJenisPublikasi);
    }
  }

  let rekap: Awaited<ReturnType<typeof ambilRekapDtps>> | null = null;
  let hasilDosen: Awaited<ReturnType<typeof daftarDosen>> | null = null;
  let daftarKegiatanRes: Awaited<ReturnType<typeof daftarDtpsKegiatan>> | null =
    null;
  let daftarPublikasiRes: Awaited<
    ReturnType<typeof daftarDtpsPublikasi>
  > | null = null;
  let pesanValidasiFilter: string | null = null;

  try {
    const [dataRekap, dataDosen] = await Promise.all([
      ambilRekapDtps(),
      daftarDosen({ page: 1, pageSize: 200 }),
    ]);
    rekap = dataRekap;
    hasilDosen = dataDosen;

    if (adalahKegiatan) {
      const parsed = parseDtpsKegiatanFilters(queryParams);
      if (!parsed.ok) {
        pesanValidasiFilter = parsed.message;
      } else {
        daftarKegiatanRes = await daftarDtpsKegiatan(
          parsed.value,
          perms.canManageDtps,
        );
      }
    } else {
      const parsed = parseDtpsPublikasiFilters(queryParams);
      if (!parsed.ok) {
        pesanValidasiFilter = parsed.message;
      } else {
        daftarPublikasiRes = await daftarDtpsPublikasi(
          parsed.value,
          perms.canManageDtps,
        );
      }
    }
  } catch (error) {
    console.error("Halaman Rekap DTPS:", error);
    rekap = null;
  }

  const resetTabHref = `${tab === "penelitian" ? BASE_PATH : `${BASE_PATH}?tab=${tab}`}${ANCHOR_DAFTAR}`;

  if (!rekap || !hasilDosen) {
    return (
      <>
        <TridharmaPageHeader
          title="Rekap & Pengkategorian DTPS"
          subtitle="Rekapitulasi kinerja penelitian, PkM, dan publikasi ilmiah DTPS per rentang tahun TS-[n]."
          basePath={BASE_PATH}
        />
        <DtpsTabs aktif={tab} />
        <section
          role="alert"
          className={cn(
            tridharmaCardClass,
            "flex items-start gap-3 border border-[var(--color-danger-solid)]/30 bg-[var(--color-danger-bg)] p-6 text-sm text-[var(--color-danger-solid)]",
          )}
        >
          <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-bold">Gagal memuat data rekap DTPS dari server</p>
            <p className="mt-1 text-xs leading-5">
              Terjadi gangguan saat membaca data database atau migrasi kolom DTPS
              belum diterapkan. Muat ulang halaman ini untuk mencoba kembali.
            </p>
          </div>
        </section>
      </>
    );
  }

  const ts = rekap.ts;
  const totalBelumSemua =
    rekap.penelitian.belum_dikategorikan.jumlah +
    rekap.pkm.belum_dikategorikan.jumlah +
    rekap.publikasi_belum_dikategorikan.jumlah;

  const jumlahPerTab = {
    penelitian: rekap.penelitian.total.jumlah,
    publikasi_penelitian: rekap.publikasi_penelitian.total.jumlah,
    pkm: rekap.pkm.total.jumlah,
    publikasi_pkm: rekap.publikasi_pkm.total.jumlah,
  };

  const dosenOpsi = hasilDosen.items.map((d) => ({
    value: String(d.id),
    label: d.nama ?? `SINTA ID ${d.sinta_id ?? d.id}`,
  }));

  // Konfigurasi tabel rekap matriks atas sesuai tab aktif
  const infoRekap = (() => {
    if (tab === "penelitian" || tab === "pkm") {
      const adalahPenelitian = tab === "penelitian";
      const t = adalahPenelitian ? rekap.penelitian : rekap.pkm;
      const baris: BarisRekapUi[] = t.baris.map((b) => ({
        no: b.no,
        kode: b.kode,
        label: b.label,
        nilaiPerTahun: { ts_2: b.ts_2, ts_1: b.ts_1, ts: b.ts },
        jumlah: b.jumlah,
      }));
      const nama = adalahPenelitian ? "penelitian" : "PkM";
      return {
        judul: adalahPenelitian ? "Data Penelitian DTPS" : "Data PkM DTPS",
        subjudul: `Jumlah judul ${adalahPenelitian ? "penelitian" : "pengabdian kepada masyarakat (PkM)"} unik per sumber pembiayaan pada rentang 3 tahun (${ts - 2} s.d. ${ts}).`,
        labelKategoriHeader: "Sumber Pembiayaan",
        labelKelompokTahun: `3 Tahun: TS-2 (${ts - 2}) s.d. TS (${ts})`,
        kolomTahun: t.rentang_tahun,
        baris,
        totalPerTahun: {
          ts_2: t.total.ts_2,
          ts_1: t.total.ts_1,
          ts: t.total.ts,
        },
        totalJumlah: t.total.jumlah,
        belumJumlah: t.belum_dikategorikan.jumlah,
        pesanBelum: `Terdapat ${t.belum_dikategorikan.jumlah} kegiatan ${nama} pada rentang ${ts - 2} - ${ts} yang belum memiliki kategori pembiayaan DTPS.`,
        hrefBelum: `${BASE_PATH}${adalahPenelitian ? "?" : "?tab=pkm&"}status_kategori=belum&rentang_ts=true${ANCHOR_DAFTAR}`,
      };
    }

    const adalahPubPenelitian = tab === "publikasi_penelitian";
    const t = adalahPubPenelitian
      ? rekap.publikasi_penelitian
      : rekap.publikasi_pkm;
    const baris: BarisRekapUi[] = t.baris.map((b) => ({
      no: b.no,
      kode: b.kode,
      label: b.label,
      nilaiPerTahun: { ts_3: b.ts_3, ts_2: b.ts_2, ts_1: b.ts_1, ts: b.ts },
      jumlah: b.jumlah,
    }));
    return {
      judul: adalahPubPenelitian
        ? "Publikasi Ilmiah Hasil Penelitian DTPS"
        : "Data Publikasi Ilmiah Hasil PkM DTPS",
      subjudul: `Jumlah judul publikasi unik per jenis publikasi pada rentang 4 tahun (${ts - 3} s.d. ${ts}).`,
      labelKategoriHeader: "Jenis Publikasi",
      labelKelompokTahun: `4 Tahun: TS-3 (${ts - 3}) s.d. TS (${ts})`,
      kolomTahun: t.rentang_tahun,
      baris,
      totalPerTahun: {
        ts_3: t.total.ts_3,
        ts_2: t.total.ts_2,
        ts_1: t.total.ts_1,
        ts: t.total.ts,
      },
      totalJumlah: t.total.jumlah,
      belumJumlah: rekap.publikasi_belum_dikategorikan.jumlah,
      pesanBelum: `Terdapat ${rekap.publikasi_belum_dikategorikan.jumlah} publikasi pada rentang ${ts - 3} - ${ts} yang belum dikategorikan ke Penelitian atau PkM.`,
      hrefBelum: `${BASE_PATH}?tab=${tab}&status_kategori=belum&rentang_ts=true${ANCHOR_DAFTAR}`,
    };
  })();

  const kunciFilterAktif = adalahKegiatan
    ? (["q", "status_kategori", "rentang_ts", "sumber_pembiayaan_dtps", "dosen_id"] as const)
    : (["q", "status_kategori", "rentang_ts", "jenis_publikasi_dtps", "dosen_id"] as const);

  const adaFilter = kunciFilterAktif.some((k) =>
    Boolean(firstParam(sp[k])?.trim()),
  );

  const totalBaris = adalahKegiatan
    ? (daftarKegiatanRes?.total ?? 0)
    : (daftarPublikasiRes?.total ?? 0);
  const jumlahTampil = adalahKegiatan
    ? (daftarKegiatanRes?.items.length ?? 0)
    : (daftarPublikasiRes?.items.length ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalBaris / PAGE_SIZE));

  if (totalBaris > 0 && jumlahTampil === 0 && pageParam > 1) {
    redirect(buatUrlDtps(sp, tab, kunciFilterAktif, 1));
  }

  const from = totalBaris === 0 ? 0 : (pageParam - 1) * PAGE_SIZE + 1;
  const to = totalBaris === 0 ? 0 : (pageParam - 1) * PAGE_SIZE + jumlahTampil;
  const labelEntitas =
    tab === "penelitian"
      ? "penelitian"
      : tab === "pkm"
        ? "PkM"
        : "publikasi";
  const hrefSumberTridharma =
    tab === "penelitian"
      ? "/tridharma/penelitian"
      : tab === "pkm"
        ? "/tridharma/pengabdian"
        : "/tridharma/publikasi";
  const labelHalamanSumber =
    tab === "penelitian"
      ? "Penelitian"
      : tab === "pkm"
        ? "Pengabdian"
        : "Publikasi";

  const kolomNo = <T,>(): DataTableColumn<T> => ({
    key: "no",
    header: "No",
    headerClassName: "w-14",
    cellClassName: "text-xs font-semibold text-[var(--color-text-secondary)] tabular-nums",
    render: (_, i) => from + i,
  });

  const kolomKegiatan: DataTableColumn<ItemKegiatan>[] = [
    kolomNo<ItemKegiatan>(),
    {
      key: "judul",
      header: "Judul & Informasi Pendanaan",
      cellClassName: "whitespace-normal py-4 align-top",
      render: (item) => {
        const timTeks = item.peserta
          .map((p) => (p.peran === "ketua" ? `${p.nama} (Ketua)` : p.nama))
          .join("; ");
        return (
          <>
            <p className="text-sm font-semibold leading-5 text-[var(--color-text-ink)]">
              {item.judul}
            </p>
            {timTeks && (
              <p className="mt-1 line-clamp-2 text-xs leading-4 text-[var(--color-text-secondary)]">
                Tim: {timTeks}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
              <span className="rounded-md bg-[var(--color-tint-primary)] px-2 py-0.5 font-semibold text-[var(--color-primary-strong)]">
                Sumber dana: {item.sumber_dana || "Tidak tertulis"}
              </span>
              {item.skema && (
                <span className="rounded-md bg-[var(--color-tint-neutral)] px-2 py-0.5 font-medium text-[var(--color-text-secondary)]">
                  Skema: {item.skema}
                </span>
              )}
              {item.dana_nominal > 0 && (
                <span className="rounded-md bg-[var(--color-tint-sky)] px-2 py-0.5 font-semibold tabular-nums text-[var(--color-text-ink)]">
                  {formatRupiah.format(item.dana_nominal)}
                </span>
              )}
              <span className="rounded-md bg-[var(--color-tint-neutral)] px-2 py-0.5 text-[11px] font-bold uppercase text-[var(--color-text-secondary)]">
                {item.sumber}
              </span>
            </div>
          </>
        );
      },
    },
    {
      key: "tahun",
      header: "Tahun",
      headerClassName: "w-28",
      cellClassName: "align-top py-4",
      render: (item) => <KolomTahun tahun={item.tahun} ts={ts} maks={2} />,
    },
    {
      key: "kategori",
      header: "Kategori Pembiayaan DTPS",
      headerClassName: "w-[270px]",
      cellClassName: "whitespace-normal align-top py-4",
      render: (item) =>
        perms.canManageDtps ? (
          <KategoriKegiatanDtpsControl
            id={item.id}
            nilaiAwal={item.sumber_pembiayaan_dtps as SumberPembiayaanDtps | null}
          />
        ) : (
          <BadgeKategoriBacaSaja
            terisi={item.sumber_pembiayaan_dtps !== null}
            label={labelSumberPembiayaanDtps(
              item.sumber_pembiayaan_dtps as SumberPembiayaanDtps | null,
            )}
          />
        ),
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      headerClassName: "w-20",
      cellClassName: "align-top py-3",
      render: (item) => (
        <TridharmaRowActions
          detailHref={`/tridharma/${item.jenis === "penelitian" ? "penelitian" : "pengabdian"}/${item.id}`}
          detailLabel={`Lihat detail kegiatan: ${item.judul}`}
        />
      ),
    },
  ];

  const defaultLuaran: LuaranPublikasiDtps =
    tab === "publikasi_pkm" ? "pkm" : "penelitian";

  const kolomPublikasi: DataTableColumn<ItemPublikasi>[] = [
    kolomNo<ItemPublikasi>(),
    {
      key: "judul",
      header: "Judul Publikasi & Indeksasi",
      cellClassName: "whitespace-normal py-4 align-top",
      render: (item) => (
        <>
          <p className="text-sm font-semibold leading-5 text-[var(--color-text-ink)]">
            {item.judul}
          </p>
          <p className="mt-1 line-clamp-2 text-xs leading-4 text-[var(--color-text-secondary)]">
            Penulis: {item.penulis || "-"}
          </p>
          {item.jurnal && (
            <p className="mt-0.5 text-xs leading-4 text-[var(--color-text-secondary)]">
              Jurnal / Forum: {item.jurnal}
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
            {item.kuartil && (
              <span className="rounded-md bg-[var(--color-tint-sky)] px-2 py-0.5 font-bold text-[var(--color-text-ink)]">
                {item.kuartil}
              </span>
            )}
            {item.akreditasi && (
              <span className="rounded-md bg-[var(--color-tint-sky)] px-2 py-0.5 font-bold text-[var(--color-text-ink)]">
                {item.akreditasi}
              </span>
            )}
            {item.jenis && (
              <span className="rounded-md bg-[var(--color-tint-neutral)] px-2 py-0.5 font-medium text-[var(--color-text-secondary)]">
                Jenis SINTA: {item.jenis}
              </span>
            )}
            {item.sumber_artikel.map((src) => (
              <span
                key={src}
                className="rounded-md bg-[var(--color-tint-primary)] px-2 py-0.5 font-semibold text-[var(--color-primary-strong)]"
              >
                {LABEL_SUMBER_ARTIKEL[src] ?? src}
              </span>
            ))}
          </div>
        </>
      ),
    },
    {
      key: "tahun",
      header: "Tahun",
      headerClassName: "w-28",
      cellClassName: "align-top py-4",
      render: (item) => <KolomTahun tahun={item.tahun} ts={ts} maks={3} />,
    },
    {
      key: "kategori",
      header: "Luaran & Jenis Publikasi DTPS",
      headerClassName: "w-[340px]",
      cellClassName: "whitespace-normal align-top py-4",
      render: (item) =>
        perms.canManageDtps ? (
          <KategoriPublikasiDtpsControl
            id={item.id}
            luaranAwal={item.luaran_dtps as LuaranPublikasiDtps | null}
            jenisAwal={item.jenis_publikasi_dtps as JenisPublikasiDtps | null}
            defaultLuaran={defaultLuaran}
          />
        ) : (
          <BadgeKategoriBacaSaja
            terisi={
              item.luaran_dtps !== null && item.jenis_publikasi_dtps !== null
            }
            label={labelKategoriPublikasiDtps(
              item.luaran_dtps as LuaranPublikasiDtps | null,
              item.jenis_publikasi_dtps as JenisPublikasiDtps | null,
            )}
          />
        ),
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      headerClassName: "w-20",
      cellClassName: "align-top py-3",
      render: (item) => (
        <TridharmaRowActions
          detailHref={`/tridharma/publikasi/${item.id}`}
          detailLabel={`Lihat detail publikasi: ${item.judul}`}
        />
      ),
    },
  ];

  const selectFilters = [
    {
      name: "status_kategori",
      label: "Status:",
      allLabel: "Semua",
      defaultValue: rawStatus,
      options: [
        { value: "belum", label: "Belum dikategorikan" },
        { value: "sudah", label: "Sudah dikategorikan" },
      ],
    },
    {
      name: "rentang_ts",
      label: "Tahun:",
      allLabel: "Semua tahun",
      defaultValue: rawRentangTs,
      options: [
        {
          value: "true",
          label: adalahKegiatan
            ? `Rentang TS (${ts - 2} - ${ts})`
            : `Rentang TS (${ts - 3} - ${ts})`,
        },
      ],
    },
    adalahKegiatan
      ? {
          name: "sumber_pembiayaan_dtps",
          label: "Pembiayaan:",
          allLabel: "Semua",
          defaultValue: rawKategoriKegiatan,
          options: DAFTAR_SUMBER_PEMBIAYAAN_DTPS.map((o) => ({
            value: o.kode,
            label: `${o.no}. ${o.label}`,
          })),
        }
      : {
          name: "jenis_publikasi_dtps",
          label: "Jenis:",
          allLabel: "Semua",
          defaultValue: rawJenisPublikasi,
          options: DAFTAR_JENIS_PUBLIKASI_DTPS.map((o) => ({
            value: o.kode,
            label: `${o.no}. ${o.label}`,
          })),
        },
    {
      name: "dosen_id",
      label: "Dosen:",
      allLabel: "Semua dosen",
      defaultValue: rawDosenId,
      options: dosenOpsi,
    },
  ];

  const topContent = (
    <>
      <div className="border-b border-[var(--color-border-default)] px-4 pb-4 pt-5 sm:px-6">
        <h2
          id="judul-daftar-dtps"
          className="flex items-center gap-2 text-base font-bold leading-6 text-[var(--color-text-ink)]"
        >
          <ClipboardList
            className="size-4.5 shrink-0 text-[var(--color-primary-strong)]"
            aria-hidden="true"
          />
          {perms.canManageDtps
            ? `Pengkategorian ${infoRekap.judul}`
            : `Daftar Rincian ${infoRekap.judul}`}
        </h2>
        <p className="mt-0.5 text-xs leading-5 text-[var(--color-text-secondary)]">
          {adalahKegiatan
            ? "Gunakan informasi sumber dana dan skema dari SINTA atau input manual sebagai acuan memilih kategori pembiayaan DTPS."
            : tab === "publikasi_penelitian"
              ? "Menampilkan publikasi hasil penelitian serta publikasi yang belum dikategorikan."
              : "Menampilkan publikasi hasil PkM serta publikasi yang belum dikategorikan."}
        </p>
      </div>
      <TridharmaFilterBar
        basePath={`${BASE_PATH}${ANCHOR_DAFTAR}`}
        searchPlaceholder={`Cari judul ${labelEntitas}...`}
        searchAriaLabel={`Cari judul ${labelEntitas} DTPS`}
        searchDefaultValue={rawQ}
        hiddenInputs={{ tab: tab === "penelitian" ? undefined : tab }}
        selectFilters={selectFilters}
        resetHref={resetTabHref}
        summary={{ from, to, total: totalBaris, entityLabel: labelEntitas }}
      />
    </>
  );

  const emptyState = adaFilter
    ? {
        icon: <Search className="size-6" aria-hidden="true" />,
        title: `Data ${labelEntitas} tidak ditemukan`,
        description:
          "Tidak ada baris yang cocok dengan kata kunci atau saringan kategori yang aktif.",
        action: (
          <Link
            href={resetTabHref}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-tint-secondary)] px-4 py-2 text-xs font-semibold text-[var(--color-text-ink)] hover:bg-[var(--color-tint-sky)]"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Reset Pencarian & Filter
          </Link>
        ),
      }
    : {
        icon: <Inbox className="size-6" aria-hidden="true" />,
        title: `Belum ada data ${labelEntitas} tercatat`,
        description: `Tarik data SINTA dosen atau tambahkan data ${labelEntitas} terlebih dahulu agar dapat dikategorikan ke borang DTPS.`,
        action: (
          <Link
            href={hrefSumberTridharma}
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--color-primary-strong)] px-4 py-2 text-xs font-semibold text-[var(--color-text-inverse)] hover:bg-[var(--color-primary)]"
          >
            Buka Halaman {labelHalamanSumber}
          </Link>
        ),
      };

  const pagination = {
    page: pageParam,
    totalPages,
    from,
    to,
    total: totalBaris,
    itemLabel: `data ${labelEntitas}`,
    buildHref: (p: number) => buatUrlDtps(sp, tab, kunciFilterAktif, p),
  };

  return (
    <>
      <TridharmaPageHeader
        title="Rekap & Pengkategorian DTPS"
        subtitle={
          perms.canManageDtps
            ? `Tahun penilaian aktif TS = ${ts}. Pilih kategori DTPS pada daftar di bawah untuk memperbarui tabel rekap secara langsung.`
            : `Tahun penilaian aktif TS = ${ts}. Ringkasan capaian penelitian, PkM, dan publikasi ilmiah DTPS Program Studi RPL.`
        }
        basePath={BASE_PATH}
        totalBadges={[
          {
            icon: <CalendarRange className="size-5" aria-hidden="true" />,
            label: "Tahun Sekarang (TS)",
            valueText: String(ts),
          },
          {
            icon:
              totalBelumSemua > 0 ? (
                <Clock className="size-5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="size-5" aria-hidden="true" />
              ),
            label: "Belum Dikategorikan (Rentang TS)",
            valueText: `${totalBelumSemua} Data`,
            iconClass:
              totalBelumSemua > 0
                ? "bg-[var(--color-tint-accent)] text-[var(--color-warning-text)]"
                : "bg-[var(--color-success-bg)] text-[var(--color-success-text)]",
          },
        ]}
      />

      <DtpsTabs aktif={tab} jumlahPerTab={jumlahPerTab} />

      <TabelRekapDtps
        judul={infoRekap.judul}
        subjudul={infoRekap.subjudul}
        labelKategoriHeader={infoRekap.labelKategoriHeader}
        labelKelompokTahun={infoRekap.labelKelompokTahun}
        kolomTahun={infoRekap.kolomTahun}
        baris={infoRekap.baris}
        totalPerTahun={infoRekap.totalPerTahun}
        totalJumlah={infoRekap.totalJumlah}
        belumDikategorikanJumlah={infoRekap.belumJumlah}
        pesanBelumDikategorikan={infoRekap.pesanBelum}
        hrefFilterBelum={infoRekap.hrefBelum}
      />

      <div id="daftar-dtps" className="scroll-mt-20">
        {adalahKegiatan ? (
          <DataTable
            minWidthClassName="min-w-[780px]"
            topContent={topContent}
            columns={kolomKegiatan}
            data={daftarKegiatanRes?.items ?? []}
            getRowKey={(item) => item.id}
            error={pesanValidasiFilter ?? undefined}
            emptyState={emptyState}
            pagination={pesanValidasiFilter ? undefined : pagination}
          />
        ) : (
          <DataTable
            minWidthClassName="min-w-[860px]"
            topContent={topContent}
            columns={kolomPublikasi}
            data={daftarPublikasiRes?.items ?? []}
            getRowKey={(item) => item.id}
            error={pesanValidasiFilter ?? undefined}
            emptyState={emptyState}
            pagination={pesanValidasiFilter ? undefined : pagination}
          />
        )}
      </div>
    </>
  );
}

function DtpsSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col gap-4 sm:gap-6"
    >
      <div className="rounded-xl bg-[var(--color-bg-surface)] p-6 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
        <p className="text-sm font-semibold text-[var(--color-text-secondary)]">
          Memuat rekap dan daftar DTPS...
        </p>
        <div className="mt-3 h-8 w-64 animate-pulse rounded-lg bg-[var(--color-tint-primary)] motion-reduce:animate-none" />
      </div>
      <div className="h-12 animate-pulse rounded-xl bg-[var(--color-bg-surface)] motion-reduce:animate-none" />
      <div className="h-[260px] animate-pulse rounded-xl bg-[var(--color-bg-surface)] motion-reduce:animate-none" />
      <div className="h-[420px] animate-pulse rounded-xl bg-[var(--color-bg-surface)] motion-reduce:animate-none" />
    </div>
  );
}

export default function TridharmaDtpsPage({
  searchParams,
}: {
  searchParams: Promise<TridharmaSearchParams>;
}) {
  return (
    <div className="flex flex-col gap-4 pb-6 sm:gap-6">
      <div className="flex flex-col gap-4 px-4 pt-4 sm:gap-6 sm:px-6">
        <Suspense fallback={<DtpsSkeleton />}>
          <DtpsContent searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
