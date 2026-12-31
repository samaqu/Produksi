import type { Metadata } from "next";
import { BomPage } from "@/features/bom/components/BomPage";
import { getBomData } from "@/features/bom/queries";
import { requireUser } from "@/features/auth/session";

export const metadata: Metadata = { title: "Bahan per Pcs" };
export const dynamic = "force-dynamic";

export default async function BahanRoute() {
  await requireUser();
  const data = await getBomData();
  return <BomPage data={data} />;
}
