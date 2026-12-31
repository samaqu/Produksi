import type { Metadata } from "next";
import { requireUser } from "@/features/auth/session";
import { SheetView } from "@/features/sheets/components/SheetView";
import { getFabricSpecs } from "@/features/sheets/queries";
import { formatCurrency } from "@/lib/format";

export const metadata: Metadata = { title: "Spek Kain" };
export const dynamic = "force-dynamic";

export default async function SpekKainRoute() {
  await requireUser();
  const specs = await getFabricSpecs();
  return (
    <SheetView
      title="Spek Kain"
      subtitle="Berat, komposisi, dan harga mulai tiap kode kain."
      sheets={[
        {
          label: "Spek",
          columns: [{ label: "Kode kain" }, { label: "Status" }, { label: "GSM" }, { label: "Komposisi" }, { label: "Harga mulai" }],
          rows: specs.map((spec) => ({
            key: spec.code,
            cells: [
              spec.code,
              spec.status ?? "-",
              spec.gsm ?? "-",
              spec.composition ?? "-",
              spec.startingPrice === null ? "-" : formatCurrency(spec.startingPrice),
            ],
          })),
        },
      ]}
    />
  );
}
