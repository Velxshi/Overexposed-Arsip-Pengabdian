"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ChevronDown, LogIn, LogOut, User as UserIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface User {
  sub: string;
  name: string;
  email: string;
  nip: string | null;
  role: string;
  dosen_id: number | null;
}

function formatRoleLabel(role: string): string {
  switch (role) {
    case "Staff_Kaprodi":
      return "Staff Kaprodi";
    default:
      return role;
  }
}

export default function TopBar() {
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [openPathname, setOpenPathname] = useState<string | null>(null);
  const [sessionVersion, setSessionVersion] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const menuOpen = openPathname === pathname;
  const closeMenu = useCallback(() => setOpenPathname(null), []);

  useEffect(() => {
    let active = true;

    const loadUser = async () => {
      try {
        const response = await fetch("/api/me", {
          method: "GET",
          cache: "no-store",
          credentials: "include",
        });

        if (!active) return;

        if (!response.ok) {
          setUser(null);
          return;
        }

        const data = await response.json();
        if (!active) return;

        if (data.authenticated) {
          setUser(data.user);
        } else {
          setUser(null);
        }
      } catch (error) {
        console.error("Error mengambil session:", error);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadUser();

    return () => {
      active = false;
    };
  }, [pathname, sessionVersion]);

  useEffect(() => {
    const onSessionUpdated = () => {
      setSessionVersion((v) => v + 1);
    };
    window.addEventListener("app:session-updated", onSessionUpdated);
    return () => {
      window.removeEventListener("app:session-updated", onSessionUpdated);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        closeMenu();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu();
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen, closeMenu]);

  if (pathname === "/login" || pathname.startsWith("/login/")) {
    return null;
  }

  const initials =
    user?.name
      ?.split(" ")
      .map((word) => word[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "G";

  const perluIsiSinta = user !== null && (user.role === "Dosen" || user.role === "Kaprodi") && user.dosen_id === null;

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-[var(--color-tint-primary)] bg-[var(--color-bg-surface)] pl-16 pr-4 sm:pr-6 lg:px-6">
      <span className="truncate rounded-full bg-[var(--color-tint-secondary)] px-2.5 py-1 font-[family-name:var(--font-lexend)] text-[11px] font-bold leading-[14px] tracking-[0.44px] text-[var(--color-primary-strong)]">
        Semester Genap 2024/2025
      </span>

      {loading ? (
        <div className="flex items-center gap-2 py-1.5 pl-2 pr-1">
          <div className="text-right">
            <p className="font-[family-name:var(--font-lexend)] text-xs font-semibold leading-4 tracking-[0.24px] text-[var(--color-text-ink)]">Memuat...</p>
          </div>
          <Avatar className="size-8 shadow-[0_0_0_2px_#39b8fd]">
            <AvatarFallback>...</AvatarFallback>
          </Avatar>
        </div>
      ) : !user ? (
        <Link
          href="/login"
          aria-label="Masuk ke sistem"
          className="group flex min-h-11 items-center gap-2.5 rounded-xl px-2.5 py-1.5 transition-colors hover:bg-[var(--color-tint-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
        >
          <div className="text-right">
            <p className="max-w-[140px] truncate font-[family-name:var(--font-lexend)] text-xs font-semibold leading-4 tracking-[0.24px] text-[var(--color-text-ink)] sm:max-w-none">Pengunjung (Guest)</p>
            <p className="hidden whitespace-pre text-[11px] font-bold leading-[14px] tracking-[0.44px] text-[var(--color-primary-strong)] sm:block">Umum / Masuk Sistem</p>
          </div>

          <div className="flex items-center gap-1.5">
            <Avatar className="size-8 shadow-[0_0_0_2px_#39b8fd]">
              <AvatarImage src="/profile.png" alt="Pengunjung (Guest)" />
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <LogIn className="size-3.5 text-[var(--color-primary-strong)] transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden />
          </div>
        </Link>
      ) : (
        <div ref={containerRef} className="relative">
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpenPathname((prev) => (prev === pathname ? null : pathname))}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-controls="topbar-profile-menu"
            aria-label={`Menu akun ${user.name}`}
            className={cn(
              "flex min-h-11 items-center gap-2 rounded-xl px-2.5 py-1.5 text-left transition-colors hover:bg-[var(--color-tint-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]",
              menuOpen && "bg-[var(--color-tint-primary)]",
            )}
          >
            <div className="text-right">
              <p className="max-w-[140px] truncate font-[family-name:var(--font-lexend)] text-xs font-semibold leading-4 tracking-[0.24px] text-[var(--color-text-ink)] sm:max-w-none">{user.name}</p>

              <p className="hidden whitespace-pre text-[11px] font-bold leading-[14px] tracking-[0.44px] text-[var(--color-text-secondary)] sm:block">{`${formatRoleLabel(user.role)} / NIP: ${user.nip || "-"}`}</p>
            </div>

            <div className="relative flex items-center gap-1">
              <Avatar className="size-8 shadow-[0_0_0_2px_#39b8fd]">
                <AvatarImage src="/profile.png" alt={user.name} />
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
              {perluIsiSinta && <span aria-hidden className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-white bg-[var(--color-warning-text)]" />}
              <ChevronDown className={cn("size-3.5 text-[var(--color-text-secondary)] transition-transform duration-150 motion-reduce:transition-none", menuOpen && "rotate-180")} aria-hidden />
            </div>
          </button>

          {menuOpen && (
            <div
              id="topbar-profile-menu"
              role="menu"
              aria-label="Menu profil pengguna"
              className="absolute right-0 top-[calc(100%+8px)] z-50 w-64 origin-top-right overflow-hidden rounded-2xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] shadow-[0_12px_32px_rgba(11,42,76,0.12)]"
            >
              <div className="border-b border-[var(--color-tint-primary)] bg-[var(--color-bg-page)]/60 px-4 py-3">
                <p className="truncate font-[family-name:var(--font-lexend)] text-sm font-semibold text-[var(--color-text-ink)]">{user.name}</p>
                <p className="mt-0.5 truncate text-xs text-[var(--color-text-secondary)]">{user.email}</p>
                <span className="mt-2 inline-flex items-center rounded-full bg-[var(--color-tint-secondary)] px-2.5 py-0.5 text-[11px] font-bold tracking-[0.3px] text-[var(--color-primary-strong)]">{formatRoleLabel(user.role)}</span>
              </div>

              <div className="p-1.5">
                <Link
                  href="/profil"
                  role="menuitem"
                  onClick={closeMenu}
                  className={cn(
                    "flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-[var(--color-text-ink)] transition-colors hover:bg-[var(--color-tint-primary)] hover:text-[var(--color-primary-strong)]",
                    pathname === "/profil" && "bg-[var(--color-tint-primary)] text-[var(--color-primary-strong)]",
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <UserIcon className="size-4 shrink-0" aria-hidden />
                    Profil Saya
                  </span>
                  {perluIsiSinta && <span className="rounded-full bg-[var(--color-warning-bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-warning-text)]">Isi SINTA ID</span>}
                </Link>
              </div>

              <div className="border-t border-[var(--color-tint-primary)] p-1.5">
                <a
                  href="/sso/logout"
                  role="menuitem"
                  onClick={closeMenu}
                  className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-[var(--color-danger-solid)] transition-colors hover:bg-[var(--color-danger-bg)]"
                >
                  <LogOut className="size-4 shrink-0" aria-hidden />
                  Keluar Sistem
                </a>
              </div>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
