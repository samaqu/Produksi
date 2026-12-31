import type { Metadata } from "next";
import { canInput } from "@/features/auth/current-user";
import { requireUser } from "@/features/auth/session";
import { DraftPage } from "@/features/schedules/components/DraftPage";
import { getDraftData } from "@/features/schedules/draft-queries";

export const metadata: Metadata = { title: "Input Jadwal" };
export const dynamic = "force-dynamic";

export default async function InputJadwalRoute({ searchParams }: { searchParams: Promise<{ po?: string }> }) {
  const user = await requireUser();
  const data = await getDraftData((await searchParams).po);
  return <DraftPage key={data.plan?.id ?? "baru"} data={data} canEdit={canInput(user.role)} />;
}
