import type { ReactNode } from "react";
import Link from "next/link";
import { BookMarked, GraduationCap } from "lucide-react";

import { cn } from "@/lib/utils";

// Penukar halaman bagian Pengajaran: Kelas dan Mata Kuliah.
export default function PengajaranTabs({ aktif }: { aktif: "kelas" | "matkul" }) {
  const item = (
    kunci: "kelas" | "matkul",
    href: string,
    label: string,
    ikon: ReactNode,
  ) => (
    <Link
      href={href}
      aria-current={aktif === kunci ? "page" : undefined}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-lg px-4 text-sm font-semibold",
        aktif === kunci
          ? "bg-[var(--color-primary-strong)] text-[var(--color-text-inverse)] shadow-sm"
          : "bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-tint-secondary)]",
      )}
    >
      {ikon}
      {label}
    </Link>
  );

  return (
    <nav aria-label="Bagian pengajaran" className="flex flex-wrap gap-2">
      {item("kelas", "/tridharma/pengajaran", "Kelas", <GraduationCap className="size-4" aria-hidden />)}
      {item("matkul", "/tridharma/pengajaran/matkul", "Mata Kuliah", <BookMarked className="size-4" aria-hidden />)}
    </nav>
  );
}