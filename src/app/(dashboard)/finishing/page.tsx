import type { Metadata } from "next";
import { canInput } from "@/features/auth/current-user";
import { requireUser } from "@/features/auth/session";
import { FinishingPage } from "@/features/finishing/components/FinishingPage";
import { getFinishingData } from "@/features/finishing/queries";

export const metadata: Metadata = { title: "Cek Finishing" };
export const dynamic = "force-dynamic";

export default async function FinishingRoute() {
  const user = await requireUser();
  return <FinishingPage plans={await getFinishingData()} canEdit={canInput(user.role)} />;
}
