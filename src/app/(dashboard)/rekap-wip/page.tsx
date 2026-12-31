import type { Metadata } from "next";
import { requireUser } from "@/features/auth/session";
import { getInventory } from "@/features/inventory/queries";
import { buildWipSheets } from "@/features/sheets/build";
import { SheetView } from "@/features/sheets/components/SheetView";

export const metadata: Metadata = { title: "Rekap WIP" };
export const dynamic = "force-dynamic";

export default async function RekapWipRoute() {
  await requireUser();
  const { rows, sizes, rackIssue } = await getInventory();
  return (
    <SheetView title="Rekap WIP" subtitle="Sudah dipotong, belum selesai." warning={rackIssue} sheets={buildWipSheets(rows, sizes)} />
  );
}
