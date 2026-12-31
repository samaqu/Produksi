import type { Metadata } from "next";
import { canInput } from "@/features/auth/current-user";
import { requireUser } from "@/features/auth/session";
import { FabricPage } from "@/features/fabric/components/FabricPage";
import { getFabricData } from "@/features/fabric/queries";

export const metadata: Metadata = { title: "Stok Kain" };
export const dynamic = "force-dynamic";

export default async function KainRoute() {
  const user = await requireUser();
  return <FabricPage data={await getFabricData()} canEdit={canInput(user.role)} />;
}
