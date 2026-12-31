import type { Metadata } from "next";
import { requireUser } from "@/features/auth/session";
import { InventoryDashboard } from "@/features/inventory/components/InventoryDashboard";
import { getInventory } from "@/features/inventory/queries";

export const metadata: Metadata = { title: "Dashboard Stok" };
export const dynamic = "force-dynamic";

export default async function StokRoute() {
  await requireUser();
  return <InventoryDashboard data={await getInventory()} />;
}
