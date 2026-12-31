import "server-only";

import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  colors,
  fabricTypes,
  planResults,
  productionPlanLines,
  productionPlans,
  products,
  series,
  sizes,
  users,
} from "@/db/schema";

export type FinishingLine = { id: string; product: string; series: string; qty: number; passed: number; left: number };
export type FinishingGroup = {
  key: string;
  planId: string;
  colorId: string;
  colorName: string;
  fabricCode: string;
  hex: string;
  size: string;
  lines: FinishingLine[];
  /** Catatan terakhir: kapan, siapa, dan alasannya kalau turun sebagian. */
  last: { at: string; by: string | null; note: string | null } | null;
};
export type FinishingPlan = { id: string; poNumber: string; groups: FinishingGroup[] };

export async function getFinishingData(): Promise<FinishingPlan[]> {
  const running = and(eq(productionPlans.status, "running"), eq(productionPlanLines.cutDone, true));
  const [lineRows, resultRows] = await Promise.all([
    db
      .select({
        id: productionPlanLines.id,
        planId: productionPlans.id,
        poNumber: productionPlans.poNumber,
        colorId: colors.id,
        colorName: colors.name,
        fabricCode: fabricTypes.code,
        hex: colors.hex,
        size: productionPlanLines.size,
        product: products.name,
        series: series.name,
        qty: productionPlanLines.qty,
      })
      .from(productionPlanLines)
      .innerJoin(productionPlans, eq(productionPlans.id, productionPlanLines.planId))
      .innerJoin(colors, eq(colors.id, productionPlanLines.colorId))
      .innerJoin(fabricTypes, eq(fabricTypes.id, colors.fabricTypeId))
      .innerJoin(products, eq(products.id, productionPlanLines.productId))
      .innerJoin(series, eq(series.id, productionPlanLines.seriesId))
      .leftJoin(sizes, eq(sizes.label, productionPlanLines.size))
      .where(running)
      .orderBy(
        desc(productionPlans.planDate),
        sql`${sizes.sortOrder} nulls last`,
        asc(fabricTypes.sortOrder),
        asc(colors.sortOrder),
        asc(products.sortOrder),
        asc(series.sortOrder),
      ),
    db
      .select({
        lineId: planResults.planLineId,
        passQty: planResults.passQty,
        defectQty: planResults.defectQty,
        note: planResults.note,
        at: planResults.receivedAt,
        by: users.name,
      })
      .from(planResults)
      .innerJoin(productionPlanLines, eq(productionPlanLines.id, planResults.planLineId))
      .innerJoin(productionPlans, eq(productionPlans.id, productionPlanLines.planId))
      .leftJoin(users, eq(users.id, planResults.createdBy))
      .where(running)
      .orderBy(asc(planResults.receivedAt)),
  ]);

  const plans = new Map<string, FinishingPlan>();
  const groups = new Map<string, FinishingGroup>();
  for (const row of lineRows) {
    const plan = plans.get(row.planId) ?? { id: row.planId, poNumber: row.poNumber, groups: [] };
    plans.set(row.planId, plan);
    const key = `${row.planId}:${row.size}:${row.colorId}`;
    let group = groups.get(key);
    if (!group) {
      const { planId, colorId, colorName, fabricCode, hex, size } = row;
      group = { key, planId, colorId, colorName, fabricCode, hex, size, lines: [], last: null };
      groups.set(key, group);
      plan.groups.push(group);
    }
    const results = resultRows.filter((result) => result.lineId === row.id);
    const passed = results.reduce((sum, result) => sum + result.passQty, 0);
    const defect = results.reduce((sum, result) => sum + result.defectQty, 0);
    group.lines.push({
      id: row.id,
      product: row.product,
      series: row.series,
      qty: row.qty,
      passed,
      left: Math.max(0, row.qty - passed - defect),
    });
    const latest = results.at(-1);
    if (latest && (!group.last || latest.at.toISOString() > group.last.at)) {
      group.last = { at: latest.at.toISOString(), by: latest.by, note: latest.note };
    }
  }
  return [...plans.values()];
}
