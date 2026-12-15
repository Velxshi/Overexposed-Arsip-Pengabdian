import type { ReactNode } from "react";
import Link from "next/link";
import {
  BookOpenCheck,
  FileText,
  HeartHandshake,
  Microscope,
} from "lucide-react";

import { cn } from "@/lib/utils";

export type TabDtps =
  | "penelitian"
  | "publikasi_penelitian"
  | "pkm"
  | "publikasi_pkm";

export interface DtpsTabCounts {
  penelitian: number;
  publikasi_penelitian: number;
  pkm: number;
  publikasi_pkm: number;
}

const DAFTAR_TAB: ReadonlyArray<{
  kunci: TabDtps;
  label: string;
  ikon: ReactNode;
}> = [
  {
    kunci: "penelitian",
    label: "Penelitian DTPS",
    ikon: <Microscope className="size-4 shrink-0" aria-hidden="true" />,
  },
  {
    kunci: "publikasi_penelitian",
    label: "Publikasi Penelitian DTPS",
    ikon: <FileText className="size-4 shrink-0" aria-hidden="true" />,
  },
  {
    kunci: "pkm",
    label: "PkM DTPS",
    ikon: <HeartHandshake className="size-4 shrink-0" aria-hidden="true" />,
  },
  {
    kunci: "publikasi_pkm",
    label: "Publikasi PkM DTPS",
    ikon: <BookOpenCheck className="size-4 shrink-0" aria-hidden="true" />,
  },
];

export default function DtpsTabs({
  aktif,
  jumlahPerTab,
}: {
  aktif: TabDtps;
  jumlahPerTab?: DtpsTabCounts;
}) {
  return (
    <nav
      aria-label="Kategori borang DTPS"
      className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:flex xl:flex-wrap"
    >
      {DAFTAR_TAB.map((tab) => {
        const sedangAktif = aktif === tab.kunci;
        const href =
          tab.kunci === "penelitian"
            ? "/tridharma/dtps"
            : `/tridharma/dtps?tab=${tab.kunci}`;
        const jumlah = jumlahPerTab?.[tab.kunci];

        return (
          <Link
            key={tab.kunci}
            href={href}
            aria-current={sedangAktif ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center justify-between gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors",
              sedangAktif
                ? "border-[var(--color-primary-strong)] bg-[var(--color-primary-strong)] text-[var(--color-text-inverse)] shadow-sm"
                : "border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] text-[var(--color-text-ink)] hover:border-[var(--color-primary-strong)] hover:bg-[var(--color-tint-secondary)]",
            )}
          >
            <span className="flex items-center gap-2">
              {tab.ikon}
              <span>{tab.label}</span>
            </span>
            {jumlah !== undefined && (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs font-bold tabular-nums",
                  sedangAktif
                    ? "bg-white/20 text-[var(--color-text-inverse)] dark:bg-[#091326]/20"
                    : "bg-[var(--color-tint-primary)] text-[var(--color-primary-strong)]",
                )}
              >
                {jumlah}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
