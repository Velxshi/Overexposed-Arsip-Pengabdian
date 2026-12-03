import type { Metadata } from "next";
import DashboardPage from "@/components/Arsip/Dashboard/Dashboardpage";

export const metadata: Metadata = {
  title: "Dashboard Arsip | Sistem Informasi RPL",
  description: "Ringkasan dan aktivitas terbaru Arsip Program Studi RPL.",
};

export default function ArsipDashboardRootPage() {
  return <DashboardPage />;
}
