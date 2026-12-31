import type { Metadata } from "next";
import { Button } from "@/components/ui/controls";
import { Card } from "@/components/ui/primitives";
import { logout } from "@/features/auth/actions";
import { SettingsPage } from "@/features/settings/components/SettingsPage";
import { getSettingsData } from "@/features/settings/queries";
import { requireUser } from "@/features/auth/session";

export const metadata: Metadata = { title: "Pengaturan" };
export const dynamic = "force-dynamic";

export default async function PengaturanRoute() {
  const user = await requireUser();
  const data = await getSettingsData();
  return (
    <>
      <SettingsPage data={data} />
      <Card className="pad row sp">
        <div>
          <b>{user.name}</b>
          <div className="sub">{user.roleLabel}</div>
        </div>
        <form action={logout}>
          <Button type="submit">Keluar</Button>
        </form>
      </Card>
    </>
  );
}
