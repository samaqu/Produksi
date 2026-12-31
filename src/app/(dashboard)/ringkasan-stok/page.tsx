import type { Metadata } from "next";
import { requireUser } from "@/features/auth/session";
import { getFabricStock } from "@/features/fabric/queries";
import { getInventory } from "@/features/inventory/queries";
import { buildSummarySheets } from "@/features/sheets/build";
import { SheetView } from "@/features/sheets/components/SheetView";

export const metadata: Metadata = { title: "Ringkasan Stok" };
export const dynamic = "force-dynamic";

export default async function RingkasanStokRoute() {
  await requireUser();
  const [{ rows, sizes, rackIssue }, fabric] = await Promise.all([getInventory(), getFabricStock()]);
  return (
    <SheetView
      title="Ringkasan Stok"
      subtitle="Baju, kain, dan WIP. Kain yang belum didata tidak ikut dihitung."
      warning={rackIssue}
      sheets={buildSummarySheets(rows, fabric, sizes)}
    />
  );
}
