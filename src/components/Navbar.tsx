// components/Sidebar.tsx
"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Home, LayoutDashboard, Inbox, ShieldCheck, FolderUp, ScrollText, FileText, Microscope, HeartHandshake, ClipboardCheck, BookOpen, GraduationCap, TableProperties, Users, LogIn, Menu, X, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { getArsipPermissions } from "@/lib/rbac";
import { useLiveSession } from "@/components/useLiveSession";

type Permissions = ReturnType<typeof getArsipPermissions>;

type BoolPermissionKey = {
  [K in keyof Permissions]: Permissions[K] extends boolean ? K : never;
}[keyof Permissions];

type NavItem = {
  label: string;
  href: string;
  exact?: boolean;
  matchPrefixes?: string[];
  icon: LucideIcon;
  izin?: BoolPermissionKey; // kosong = semua user yang login boleh lihat
};

type NavGroup = {
  title: string;
  items: NavItem[];
};

const mainItem: NavItem = {
  label: "Menu Utama",
  href: "/",
  exact: true,
  icon: Home,
};

const groups: NavGroup[] = [
  {
    title: "Menu Arsip",
    items: [
      {
        label: "Dashboard",
        href: "/arsip",
        exact: true,
        icon: LayoutDashboard,
        izin: "canViewArsip",
      },
      {
        label: "Daftar Arsip",
        href: "/arsip/daftar",
        icon: Inbox,
        izin: "canViewArsip",
      },
      {
        label: "Validasi Arsip",
        href: "/arsip/validasi",
        icon: ShieldCheck,
        izin: "canValidate",
      },
      {
        label: "Kategori",
        href: "/arsip/kategori",
        icon: FolderUp,
        izin: "canViewKategori",
      },
    ],
  },
  {
    title: "Menu Tridharma",
    items: [
      {
        label: "Dashboard",
        href: "/tridharma",
        exact: true,
        icon: LayoutDashboard,
      },
      { label: "Publikasi", href: "/tridharma/publikasi", icon: FileText },
      { label: "Penelitian", href: "/tridharma/penelitian", icon: Microscope },
      {
        label: "Pengabdian",
        href: "/tridharma/pengabdian",
        icon: HeartHandshake,
      },
      { label: "HKI", href: "/tridharma/hki", icon: ClipboardCheck },
      { label: "Buku", href: "/tridharma/buku", icon: BookOpen },
      {
        label: "Pengajaran",
        href: "/tridharma/pengajaran",
        icon: GraduationCap,
        izin: "canViewPengajaran",
      },
      {
        label: "Rekap DTPS",
        href: "/tridharma/dtps",
        icon: TableProperties,
        izin: "canViewDtps",
      },
      {
        label: "Dosen",
        href: "/tridharma/dosen",
        icon: Users,
        izin: "canViewDaftarDosen",
      },
    ],
  },
  {
    title: "Menu Sistem",
    items: [
      {
        label: "Log Aktivitas",
        href: "/log",
        matchPrefixes: ["/log", "/arsip/log"],
        icon: ScrollText,
        izin: "canViewLogAktivitas",
      },
    ],
  },
];

function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (item.exact) {
    return pathname === item.href;
  }
  const prefixes = item.matchPrefixes ?? [item.href];
  return prefixes.some((prefix) => pathname === prefix || (prefix !== "/" && pathname.startsWith(`${prefix}/`)));
}

function NavLink({ item, active, onSelect }: { item: NavItem; active: boolean; onSelect?: () => void }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      prefetch={false}
      onClick={onSelect}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex h-13 w-full items-center gap-3 rounded-xl px-4 text-base transition-[background-color,color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.99] motion-reduce:transition-none lg:h-15 lg:text-lg",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active
          ? "bg-[#0000B8] font-semibold text-white shadow-sm dark:bg-[#2563eb]"
          : "font-normal text-[var(--color-text-secondary)] hover:translate-x-1 hover:bg-[var(--color-tint-primary)] hover:text-[var(--color-text-ink)]",
      )}
    >
      <Icon className={cn("size-6 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:size-7", !active && "group-hover:scale-105")} strokeWidth={1.75} />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function Logo() {
  const uid = React.useId();
  const gradGold = `${uid}-gold`;
  const gradNavy = `${uid}-navy`;

  return (
    <svg
      viewBox="0 0 804 997"
      preserveAspectRatio="xMidYMid meet"
      className="h-12 w-auto shrink-0 dark:brightness-125 lg:h-14"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M101.716 755.235L0.708008 656.248L271.408 381.507L0.708008 105.757L100.705 6.76929L474.433 381.507L101.716 755.235Z" fill={`url(#${gradGold})`} stroke="black" />
      <path d="M770.386 995.633H568.371L276.459 699.681L600.693 375.447L326.963 102.726L427.97 0.708862L802.708 375.447L478.474 699.681L770.386 995.633Z" fill={`url(#${gradNavy})`} stroke="black" />
      <defs>
        <linearGradient id={gradGold} x1="237.571" y1="6.76929" x2="237.571" y2="755.235" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFC100" />
          <stop offset="1" stopColor="#FF9500" />
        </linearGradient>
        <linearGradient id={gradNavy} x1="539.584" y1="0.708862" x2="539.584" y2="995.633" gradientUnits="userSpaceOnUse">
          <stop stopColor="#20427A" />
          <stop offset="1" stopColor="#23294F" />
        </linearGradient>
      </defs>
    </svg>
  );
}

interface AppSidebarProps extends React.HTMLAttributes<HTMLElement> {
  permissions?: Permissions;
}

function isProtectedClientPath(pathname: string): boolean {
  return (
    pathname === "/arsip" ||
    pathname.startsWith("/arsip/") ||
    pathname === "/log" ||
    pathname.startsWith("/log/") ||
    pathname === "/profil" ||
    pathname.startsWith("/profil/") ||
    pathname === "/tridharma/pengajaran" ||
    pathname.startsWith("/tridharma/pengajaran/") ||
    pathname === "/tridharma/dtps" ||
    pathname.startsWith("/tridharma/dtps/") ||
    pathname === "/tridharma/dosen" ||
    pathname.startsWith("/tridharma/dosen/")
  );
}

export function AppSidebar({ className, permissions, ...props }: AppSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const live = useLiveSession(pathname);

  // Simpan pathname saat drawer dibuka agar otomatis tertutup ketika rute berpindah tanpa useEffect
  const [openPathname, setOpenPathname] = React.useState<string | null>(null);
  const mobileOpen = openPathname === pathname;
  const closeMobile = React.useCallback(() => setOpenPathname(null), []);

  const effectivePermissions = React.useMemo<Permissions | undefined>(() => {
    if (!live.loaded) return permissions;
    return getArsipPermissions(
      live.user
        ? {
            sub: live.user.sub,
            dosen_id: live.user.dosen_id,
            name: live.user.name,
            email: live.user.email,
            nip: live.user.nip,
            role: live.user.role,
          }
        : null,
    );
  }, [live.loaded, live.user, permissions]);

  const wasAuthenticatedRef = React.useRef<boolean>(Boolean(permissions?.isAuthenticated));
  const syncedAuthKeyRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (!live.loaded) return;
    if (pathname === "/login" || pathname.startsWith("/login/")) return;

    const liveKey = live.user ? `${live.user.sub}:${live.user.role}:${live.user.dosen_id ?? ""}` : "guest";

    if (wasAuthenticatedRef.current && !live.user) {
      // Sesi baru saja kedaluwarsa saat tab terbuka: segarkan halaman atau arahkan ke /login bila di rute privat.
      wasAuthenticatedRef.current = false;
      syncedAuthKeyRef.current = "guest";
      if (isProtectedClientPath(pathname)) {
        router.replace("/login");
      } else {
        router.refresh();
      }
      return;
    }

    if (live.user) {
      wasAuthenticatedRef.current = true;
      const serverOutOfSync = !permissions?.isAuthenticated || permissions.role !== live.user.role;
      if (serverOutOfSync && syncedAuthKeyRef.current !== liveKey) {
        syncedAuthKeyRef.current = liveKey;
        router.refresh();
      }
    }
  }, [live.loaded, live.user, pathname, permissions, router]);

  // Tutup drawer dengan tombol Escape dan kunci scroll body saat drawer terbuka
  React.useEffect(() => {
    if (!mobileOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeMobile();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen, closeMobile]);

  // Sembunyikan menu yang izinnya tidak dimiliki user.
  const visibleGroups = React.useMemo(
    () =>
      groups
        .map((group) => ({
          ...group,
          items: group.items.filter((item) => !item.izin || effectivePermissions?.[item.izin]),
        }))
        .filter((group) => group.items.length > 0),
    [effectivePermissions],
  );

  const isLoginPage = pathname === "/login" || pathname.startsWith("/login/");
  if (isLoginPage) {
    return null;
  }

  const isAuthenticated = Boolean(effectivePermissions?.isAuthenticated);

  const renderSidebarContent = (onItemSelect?: () => void) => (
    <>
      <div className="sidebar-scrollbar flex w-full flex-1 flex-col overflow-y-auto">
        <div className="flex items-center justify-between gap-2 px-4 py-5 lg:py-6">
          <div className="flex items-center gap-2">
            <Logo />
            <div className="leading-tight">
              <p className="text-base font-extrabold tracking-wider text-[var(--color-primary-strong)]">SI RPL UPI</p>
              <p className="text-xs font-semibold text-[var(--color-text-secondary)] lg:text-sm">Arsip Program Studi - Data Tridharma Dosen</p>
            </div>
          </div>

          {onItemSelect && (
            <button
              type="button"
              onClick={onItemSelect}
              aria-label="Tutup menu navigasi"
              className="flex size-11 shrink-0 items-center justify-center rounded-xl text-[var(--color-text-secondary)] transition-[background-color,color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:rotate-90 hover:bg-[var(--color-tint-primary)] hover:text-[var(--color-text-ink)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-strong)] motion-reduce:transition-none lg:hidden"
            >
              <X className="size-6" aria-hidden />
            </button>
          )}
        </div>

        <nav className="flex w-full flex-col gap-1.5 px-2 pb-4 lg:gap-2" aria-label="Navigasi utama">
          <NavLink item={mainItem} active={isNavItemActive(pathname, mainItem)} onSelect={onItemSelect} />

          {visibleGroups.map((group) => (
            <div key={group.title} className="mt-4 flex flex-col gap-1">
              <p className="px-4 pb-1 text-xs font-bold uppercase tracking-widest text-[var(--color-text-muted)] lg:text-sm">{group.title}</p>
              {group.items.map((item) => (
                <NavLink key={item.href} item={item} active={isNavItemActive(pathname, item)} onSelect={onItemSelect} />
              ))}
            </div>
          ))}
        </nav>
      </div>

      {/* Footer hanya untuk pengunjung yang belum login (tombol keluar ada di dropdown profil TopBar) */}
      {!isAuthenticated && (
        <div className="w-full border-t border-[var(--color-border-default)] bg-[var(--color-tint-primary)] px-4 py-5 lg:py-6">
          <Link href="/login" onClick={onItemSelect} className="inline-flex items-center gap-2 text-base font-semibold text-[var(--color-primary-strong)] hover:text-[var(--color-primary)] lg:text-lg">
            <LogIn className="size-6" strokeWidth={2} />
            Masuk Sistem
          </Link>
        </div>
      )}
    </>
  );

  return (
    <>
      {/* Tombol Hamburger (hanya tampil di tablet ke bawah, < 1024px) */}
      <button
        type="button"
        onClick={() => setOpenPathname(pathname)}
        aria-label="Buka menu navigasi"
        aria-expanded={mobileOpen}
        aria-controls="mobile-sidebar-drawer"
        className={cn(
          "fixed left-3 top-2.5 z-40 flex size-11 items-center justify-center rounded-xl bg-[var(--color-tint-primary)] text-[var(--color-primary-strong)] shadow-sm transition-[background-color,transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[var(--color-tint-secondary)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-strong)] motion-reduce:transition-none lg:hidden",
          mobileOpen && "pointer-events-none scale-90 opacity-0",
        )}
      >
        <Menu className="size-6" aria-hidden />
      </button>

      {/* Backdrop & Drawer untuk Tablet / Mobile (< 1024px) */}
      <div className={cn("fixed inset-0 z-50 lg:hidden", mobileOpen ? "pointer-events-auto" : "pointer-events-none")} role="dialog" aria-modal={mobileOpen ? "true" : undefined} aria-hidden={!mobileOpen} aria-label="Menu navigasi">
        <div
          aria-hidden="true"
          onClick={closeMobile}
          className={cn("fixed inset-0 bg-black/45 backdrop-blur-[2px] transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none", mobileOpen ? "opacity-100" : "opacity-0")}
        />

        <aside
          id="mobile-sidebar-drawer"
          inert={!mobileOpen ? true : undefined}
          className={cn(
            "fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col overflow-hidden bg-[var(--color-bg-surface)] shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform motion-reduce:transition-none",
            mobileOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          {renderSidebarContent(closeMobile)}
        </aside>
      </div>

      {/* Sidebar Desktop (>= 1024px) */}
      <aside className={cn("inset-y-0 left-0 z-30 hidden w-64 shrink-0 flex-col overflow-hidden border-r border-[var(--color-border-default)] bg-[var(--color-bg-surface)] lg:flex", className)} {...props}>
        {renderSidebarContent()}
      </aside>
    </>
  );
}

export default AppSidebar;
