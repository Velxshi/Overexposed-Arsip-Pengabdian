import type { Metadata } from "next";
import ValidasiArsipPage from "@/components/Arsip/ValidasiArsip/ValidasiArsipPage";

export const metadata: Metadata = {
  title: "Validasi Arsip | Sistem Informasi RPL",
};

export default function Page(props: PageProps<"/arsip/validasi">) {
  return <ValidasiArsipPage searchParams={props.searchParams} />;
}
