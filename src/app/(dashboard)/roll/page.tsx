import type { Metadata } from "next";
import { requireUser } from "@/features/auth/session";
import { rollYards } from "@/features/fabric/rules";
import { SheetView } from "@/features/sheets/components/SheetView";
import { getFabricRolls } from "@/features/sheets/queries";
import { formatDateId, formatQty } from "@/lib/format";

export const metadata: Metadata = { title: "Roll" };
export const dynamic = "force-dynamic";

export default async function RollRoute() {
  await requireUser();
  const rolls = await getFabricRolls();
  return (
    <SheetView
      title="Roll"
      subtitle="Isi tiap roll saat didata. Kain masuk dan keluar setelahnya dicatat di Stok Kain."
      sheets={[
        {
          label: "Roll",
          columns: [
            { label: "Warna" },
            { label: "Kode kain" },
            { label: "Roll ke" },
            { label: "Isi di kertas" },
            { label: "Yard", num: true, sum: true, tone: "kain" },
            { label: "Tgl masuk" },
            { label: "Sumber" },
          ],
          rows: rolls.map((roll) => ({
            key: roll.id,
            hex: roll.hex,
            cells: [
              roll.colorName,
              roll.fabricCode,
              String(roll.rollNo),
              `${formatQty(roll.amount)} ${roll.unit}`,
              rollYards(roll.amount, roll.unit),
              formatDateId(roll.receivedAt),
              roll.source ?? "-",
            ],
          })),
        },
      ]}
    />
  );
}
