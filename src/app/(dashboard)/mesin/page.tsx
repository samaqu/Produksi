import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";
import { PagePlaceholder } from "../_placeholder";
import { requireUser } from "@/features/auth/session";

export const metadata: Metadata = { title: "Mesin" };

export default async function MesinPage() {
  await requireUser();
  return (
    <>
      <PageHeader
        title="Mesin"
        subtitle="Klik salah satu mesin untuk lihat riwayat service-nya."
      />
      <PagePlaceholder phase="Mesin masuk Fase 5 (Beranda dan Mesin)" />
    </>
  );
}
