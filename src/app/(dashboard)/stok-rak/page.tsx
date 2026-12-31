import type { Metadata } from "next";
import { requireUser } from "@/features/auth/session";
import { getInventory } from "@/features/inventory/queries";
import { buildRackSheets } from "@/features/sheets/build";
import { SheetView } from "@/features/sheets/components/SheetView";

export const metadata: Metadata = { title: "Stok Rak" };
export const dynamic = "force-dynamic";

export default async function StokRakRoute() {
  await requireUser();
  const { rows, sizes, rackIssue } = await getInventory();
  return (
    <SheetView title="Stok Rak" subtitle="Langsung dari office, jadi selalu ikut stok terbaru." warning={rackIssue} sheets={buildRackSheets(rows, sizes)} />
  );
}
