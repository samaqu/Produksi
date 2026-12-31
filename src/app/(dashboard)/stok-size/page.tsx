import type { Metadata } from "next";
import { requireUser } from "@/features/auth/session";
import { SizeStock } from "@/features/inventory/components/SizeStock";
import { getInventory } from "@/features/inventory/queries";

export const metadata: Metadata = { title: "Stok per Size" };
export const dynamic = "force-dynamic";

export default async function StokSizeRoute() {
  await requireUser();
  return <SizeStock data={await getInventory()} />;
}
