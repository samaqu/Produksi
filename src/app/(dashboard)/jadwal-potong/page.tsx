import type { Metadata } from "next";
import { requireUser } from "@/features/auth/session";
import { buildCuttingSheets } from "@/features/sheets/build";
import { SheetView } from "@/features/sheets/components/SheetView";
import { getPlanLines } from "@/features/sheets/queries";

export const metadata: Metadata = { title: "Jadwal Potong" };
export const dynamic = "force-dynamic";

export default async function JadwalPotongRoute() {
  await requireUser();
  return (
    <SheetView
      title="Jadwal Potong"
      subtitle="Semua baris jadwal. Centang potong dan penjahit diisi di Jadwal Cetak."
      sheets={buildCuttingSheets(await getPlanLines())}
    />
  );
}
