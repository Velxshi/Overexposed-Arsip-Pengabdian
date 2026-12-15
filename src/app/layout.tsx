// app/layout.tsx
import * as React from "react";
import type { Metadata } from "next";
import { Lexend, Plus_Jakarta_Sans, Geist } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/session";
import { getArsipPermissions } from "@/lib/rbac";
import AppSidebar from "@/components/Navbar";
import TopBar from "@/components/Topbar";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Toaster } from "@/components/ui/sonner";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

const lexend = Lexend({
  variable: "--font-lexend",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Sistem Informasi RPL",
  description: "Portal Sistem Informasi Program Studi RPL UPI Kampus Cibiru.",
};

// Sesi hanya dibaca sekali per request walau dipakai Sidebar dan TopBar.
const getSessionOnce = React.cache(getSession);

async function SidebarSlot() {
  const session = await getSessionOnce();
  // Guest (session === null) tetap mendapat permissions role "Umum" agar sidebar Tridharma tetap tampil.
  const permissions = getArsipPermissions(session);

  return <AppSidebar permissions={permissions} className="sticky top-0 h-dvh" />;
}

async function TopBarSlot() {
  return <TopBar />;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={cn(
        "h-full",
        "antialiased",
        lexend.variable,
        plusJakartaSans.variable,
        "font-sans",
        geist.variable,
      )}
    >
      <body className="flex min-h-dvh flex-row bg-[var(--color-bg-page)] text-[var(--color-text-primary)]">
        <ThemeProvider>
          <React.Suspense fallback={<div className="hidden w-64 shrink-0 lg:block" />}>
            <SidebarSlot />
          </React.Suspense>

          <main className="flex min-h-dvh min-w-0 flex-1 flex-col">
            <React.Suspense fallback={null}>
              <TopBarSlot />
            </React.Suspense>
            <div className="flex flex-1 flex-col">{children}</div>
            <Toaster position="bottom-right" richColors closeButton />
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
