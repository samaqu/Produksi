import type { Metadata } from "next";
import { MaterialCatalog } from "@/features/materials/components/MaterialCatalog";
import { getMaterialCatalog } from "@/features/materials/queries";
import { requireUser } from "@/features/auth/session";

export const metadata: Metadata = { title: "Stok Material" };
export const dynamic = "force-dynamic";

export default async function MaterialPage() {
  await requireUser();
  const data = await getMaterialCatalog();
  return <MaterialCatalog data={data} />;
}
