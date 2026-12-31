import type { Metadata } from "next";
import { canInput } from "@/features/auth/current-user";
import { requireUser } from "@/features/auth/session";
import { getFabricStock } from "@/features/fabric/queries";
import { SchedulePage } from "@/features/schedules/components/SchedulePage";
import { getScheduleData } from "@/features/schedules/queries";

export const metadata: Metadata = { title: "Jadwal Cetak" };
export const dynamic = "force-dynamic";

export default async function JadwalRoute() {
  const user = await requireUser();
  const [data, fabric] = await Promise.all([getScheduleData(), getFabricStock()]);
  return (
    <SchedulePage
      data={data}
      yards={Object.fromEntries(fabric.map((item) => [item.colorId, item.yards]))}
      canEdit={canInput(user.role)}
    />
  );
}
