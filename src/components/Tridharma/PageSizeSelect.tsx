"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PAGE_SIZES } from "@/lib/kegiatan-config";

export function PageSizeSelect({ value }: { value: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  return (
    <select
      aria-label="Baris per halaman"
      value={value}
      onChange={(e) => {
        const p = new URLSearchParams(sp.toString());
        p.set("pageSize", e.target.value);
        p.delete("page");
        const qs = p.toString();
        router.replace(qs ? `${pathname}?${qs}` : pathname);
      }}
      className="h-8 rounded-md bg-[var(--color-tint-primary)] px-2 text-sm font-semibold text-[var(--color-text-ink)]"
    >
      {PAGE_SIZES.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </select>
  );
}
