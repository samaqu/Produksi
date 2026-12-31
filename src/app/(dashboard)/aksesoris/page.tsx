import type { Metadata } from "next";
import { AccessoryPage } from "@/features/accessories/components/AccessoryPage";
import { getAccessoriesData } from "@/features/accessories/queries";
import { requireUser } from "@/features/auth/session";

export const metadata: Metadata = { title: "Pasang Aksesoris" };
export const dynamic = "force-dynamic";

export default async function AksesorisRoute() {
  await requireUser();
  const data = await getAccessoriesData();
  return <AccessoryPage data={data} />;
}