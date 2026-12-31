import "server-only";

import { and, desc, eq, inArray, ne, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { colors, fabricMovements, fabricTypes, productionPlanLines, productionPlans, products, users } from "@/db/schema";
import { yardsFor } from "./rules";

export async function getFabricStock() {
  return db
    .select({
      colorId: colors.id,
      colorName: colors.name,
      colorCode: colors.colorCode,
      hex: colors.hex,
      fabricCode: fabricTypes.code,
      yards: sql<number>`coalesce(sum(${fabricMovements.yards}), 0)::float`,
      rolls: sql<number>`coalesce(sum(${fabricMovements.rolls}), 0)::int`,
    })
    .from(colors)
    .innerJoin(fabricTypes, eq(fabricTypes.id, colors.fabricTypeId))
    .leftJoin(fabricMovements, eq(fabricMovements.colorId, colors.id))
    .where(eq(colors.active, true))
    .groupBy(colors.id, fabricTypes.id)
    .orderBy(fabricTypes.sortOrder, colors.sortOrder);
}

/** Yard yang masih akan dipotong per warna: jadwal yang belum jalan, atau jalan tapi belum dipotong. */
async function getPlannedYards() {
  const rows = await db
    .select({
      colorId: productionPlanLines.colorId,
      product: products.name,
      qty: sql<number>`sum(${productionPlanLines.qty})::int`,
    })
    .from(productionPlanLines)
    .innerJoin(productionPlans, eq(productionPlans.id, productionPlanLines.planId))
    .innerJoin(products, eq(products.id, productionPlanLines.productId))
    .where(
      or(
        inArray(productionPlans.status, ["draft", "reserved"]),
        and(eq(productionPlans.status, "running"), eq(productionPlanLines.cutDone, false)),
      ),
    )
    .groupBy(productionPlanLines.colorId, products.name);
  const planned = new Map<string, number>();
  for (const row of rows) planned.set(row.colorId, (planned.get(row.colorId) ?? 0) + yardsFor(row.product, row.qty));
  return planned;
}

export async function getFabricData() {
  const [stock, planned, history] = await Promise.all([
    getFabricStock(),
    getPlannedYards(),
    db
      .select({
        id: fabricMovements.id,
        kind: fabricMovements.kind,
        yards: fabricMovements.yards,
        rolls: fabricMovements.rolls,
        note: fabricMovements.note,
        date: fabricMovements.occurredAt,
        colorName: colors.name,
        userName: users.name,
      })
      .from(fabricMovements)
      .innerJoin(colors, eq(colors.id, fabricMovements.colorId))
      .leftJoin(users, eq(users.id, fabricMovements.createdBy))
      .where(ne(fabricMovements.kind, "opening"))
      .orderBy(desc(fabricMovements.occurredAt), desc(fabricMovements.createdAt))
      .limit(20),
  ]);
  return { stock: stock.map((item) => ({ ...item, planned: planned.get(item.colorId) ?? 0 })), history };
}

export type FabricData = Awaited<ReturnType<typeof getFabricData>>;
