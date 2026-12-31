import type { Metadata } from "next";
import { requireUser } from "@/features/auth/session";
import { getFabricStock } from "@/features/fabric/queries";
import { getInventory } from "@/features/inventory/queries";
import { buildRecapSheets } from "@/features/sheets/build";
import { SheetView } from "@/features/sheets/components/SheetView";
import { getPlanLines } from "@/features/sheets/queries";

export const metadata: Metadata = { title: "Rekap Produksi" };
export const dynamic = "force-dynamic";

export default async function RekapProduksiRoute() {
  await requireUser();
  const [{ rows, rackIssue }, lines, fabric] = await Promise.all([getInventory(), getPlanLines(), getFabricStock()]);
  return (
    <SheetView
      title="Rekap Produksi"
      subtitle="Rencana = jadwal yang belum dipotong."
      warning={rackIssue}
      sheets={buildRecapSheets(rows, lines, fabric)}
    />
  );
}
