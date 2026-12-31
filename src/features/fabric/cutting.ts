import "server-only";

import { and, eq } from "drizzle-orm";
import type { db } from "@/db/client";
import { colors, fabricMovements, productionPlanLines, productionPlans, products } from "@/db/schema";
import { yardsFor } from "./rules";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Menyamakan kain keluar satu warna dengan baris PO yang sudah dipotong. Dihitung ulang dari awal, jadi
 * centang yang dibatalkan otomatis mengembalikan kainnya. Kain boleh minus: itu tanda stoknya salah catat.
 */
export async function syncCutFabric(tx: Tx, { planId, colorId, actorId }: { planId: string; colorId: string; actorId: string }) {
  // Kunci warna supaya centang yang hampir bersamaan dihitung bergantian.
  await tx.select({ id: colors.id }).from(colors).where(eq(colors.id, colorId)).for("update");

  const [plan] = await tx
    .select({ poNumber: productionPlans.poNumber, cutsFabric: productionPlans.cutsFabric })
    .from(productionPlans)
    .where(eq(productionPlans.id, planId));
  if (!plan?.cutsFabric) return;

  const cut = await tx
    .select({ product: products.name, qty: productionPlanLines.qty })
    .from(productionPlanLines)
    .innerJoin(products, eq(products.id, productionPlanLines.productId))
    .where(and(eq(productionPlanLines.planId, planId), eq(productionPlanLines.colorId, colorId), eq(productionPlanLines.cutDone, true)));
  const yards = cut.reduce((sum, line) => sum + yardsFor(line.product, line.qty), 0);

  if (yards === 0) {
    await tx.delete(fabricMovements).where(and(eq(fabricMovements.planId, planId), eq(fabricMovements.colorId, colorId)));
    return;
  }
  const values = {
    yards: -Math.round(yards * 100) / 100,
    occurredAt: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }),
    createdBy: actorId,
  };
  await tx
    .insert(fabricMovements)
    .values({ ...values, planId, colorId, kind: "out", rolls: 0, note: `Dipotong untuk ${plan.poNumber}` })
    .onConflictDoUpdate({ target: [fabricMovements.planId, fabricMovements.colorId], set: values });
}
