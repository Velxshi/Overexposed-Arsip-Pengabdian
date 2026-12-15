"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  bacaJson,
  bacaStatus,
  pantauStatus,
  pesanDari,
  useKesiapanServer,
  type Pesan,
} from "@/components/Tridharma/sinkron-klien";

const URL_STATUS = "/api/dosen/sinkron/status";

export default function SinkronButton() {
  const router = useRouter();
  const { server, pesan: pesanServer } = useKesiapanServer(true);
  const [berjalan, setBerjalan] = React.useState(false);
  const [pesan, setPesan] = React.useState<Pesan | null>(null);
  const dilepas = React.useRef(false);

  const pantau = React.useCallback(
    async (batal: () => boolean) => {
      const hasil = await pantauStatus(URL_STATUS, batal);
      if (!hasil) return;
      setPesan(hasil.pesan);
      if (hasil.selesai) router.refresh();
    },
    [router],
  );

  React.useEffect(() => {
    dilepas.current = false;
    let batal = false;

    (async () => {
      // Halaman bisa dimuat ulang saat sinkron masih berjalan, jadi lanjutkan memantau.
      try {
        const { status } = await bacaStatus(URL_STATUS);
        if (batal || status?.sync_status !== "IN_PROGRESS") return;
        setBerjalan(true);
        await pantau(() => batal);
        if (!batal) setBerjalan(false);
      } catch {
        // Status tidak terbaca: tombol mengikuti kesiapan server.
      }
    })();

    return () => {
      batal = true;
      dilepas.current = true;
    };
  }, [pantau]);

  async function mulai() {
    setPesan(null);
    setBerjalan(true);
    try {
      const res = await fetch("/api/dosen/sinkron", { method: "POST" });
      const body = await bacaJson(res);

      // Hanya 202 yang berarti crawl dimulai. 200 berarti dilewati aturan 7 hari.
      if (res.status !== 202) {
        setPesan({
          ok: res.ok,
          teks: pesanDari(body, `Sinkron ditolak (${res.status}).`),
        });
        return;
      }
      setPesan({ ok: true, teks: pesanDari(body, "Sinkron dimulai.") });
      await pantau(() => dilepas.current);
    } catch {
      setPesan({
        ok: false,
        teks: "Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.",
      });
    } finally {
      if (!dilepas.current) setBerjalan(false);
    }
  }

  const fase = berjalan ? "berjalan" : server;
  const label = {
    cek: "Server sedang bersiap...",
    siap: "Tarik Data SINTA",
    berjalan: "Menyinkronkan...",
    "belum-siap": "Server belum siap",
  }[fase];
  const pesanTampil = pesan ?? pesanServer;

  return (
    <div className="flex w-full min-w-0 flex-col items-stretch gap-1 sm:w-auto sm:max-w-[260px] sm:items-start">
      <button
        type="button"
        onClick={mulai}
        disabled={fase !== "siap"}
        className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[var(--color-tint-secondary)] px-4 text-xs font-semibold tracking-[0.24px] text-[var(--color-primary-strong)] hover:bg-[var(--color-tint-sky)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-strong)] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        <RefreshCw
          className={cn(
            "size-3.5 shrink-0",
            (fase === "cek" || fase === "berjalan") &&
              "animate-spin motion-reduce:animate-none",
          )}
          aria-hidden="true"
        />
        <span className="whitespace-nowrap">{label}</span>
      </button>
      {pesanTampil && (
        <p
          role="status"
          className={cn(
            "break-words text-xs leading-4",
            pesanTampil.ok
              ? "text-[var(--color-success-text)]"
              : "text-[var(--color-danger-solid)]",
          )}
        >
          {pesanTampil.teks}
        </p>
      )}
    </div>
  );
}
