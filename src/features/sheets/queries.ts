import "server-only";

import { asc, desc, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  colors,
  fabricRolls,
  fabricSpecs,
  fabricTypes,
  planResults,
  productionPlanLines,
  productionPlans,
  products,
  series,
} from "@/db/schema";
import type { PlanLine } from "./build";

export async function getPlanLines(): Promise<PlanLine[]> {
  const results = db
    .select({
      lineId: planResults.planLineId,
      passed: sql<number>`sum(${planResults.passQty})::int`.as("passed"),
      rejected:
        sql<number>`coalesce(sum(${planResults.defectQty}) filter (where ${planResults.defectAction} = 'reject'), 0)::int`.as("rejected"),
    })
    .from(planResults)
    .groupBy(planResults.planLineId)
    .as("results");

  return db
    .select({
      id: productionPlanLines.id,
      poNumber: productionPlans.poNumber,
      planDate: productionPlans.planDate,
      status: productionPlans.status,
      product: products.name,
      series: series.name,
      size: productionPlanLines.size,
      colorName: colors.name,
      hex: colors.hex,
      fabricCode: fabricTypes.code,
      qty: productionPlanLines.qty,
      cutDone: productionPlanLines.cutDone,
      tailorName: productionPlanLines.tailorName,
      sewingPaid: productionPlanLines.sewingPaid,
      passed: sql<number>`coalesce(${results.passed}, 0)`,
      rejected: sql<number>`coalesce(${results.rejected}, 0)`,
    })
    .from(productionPlanLines)
    .innerJoin(productionPlans, eq(productionPlans.id, productionPlanLines.planId))
    .innerJoin(products, eq(products.id, productionPlanLines.productId))
    .innerJoin(series, eq(series.id, productionPlanLines.seriesId))
    .innerJoin(colors, eq(colors.id, productionPlanLines.colorId))
    .innerJoin(fabricTypes, eq(fabricTypes.id, colors.fabricTypeId))
    .leftJoin(results, eq(results.lineId, productionPlanLines.id))
    .where(ne(productionPlans.status, "cancelled"))
    .orderBy(desc(productionPlans.planDate), desc(productionPlans.poNumber), asc(productionPlanLines.sortOrder));
}

export function getFabricSpecs() {
  return db.select().from(fabricSpecs).orderBy(asc(fabricSpecs.code));
}

export function getFabricRolls() {
  return db
    .select({
      id: fabricRolls.id,
      colorName: colors.name,
      hex: colors.hex,
      fabricCode: fabricTypes.code,
      rollNo: fabricRolls.rollNo,
      amount: fabricRolls.amount,
      unit: fabricRolls.unit,
      receivedAt: fabricRolls.receivedAt,
      source: fabricRolls.source,
    })
    .from(fabricRolls)
    .innerJoin(colors, eq(colors.id, fabricRolls.colorId))
    .innerJoin(fabricTypes, eq(fabricTypes.id, colors.fabricTypeId))
    .orderBy(asc(fabricTypes.sortOrder), asc(colors.sortOrder), asc(fabricRolls.rollNo));
}
