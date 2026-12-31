import "server-only";

import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { colorProducts, colors, fabricSpecs, fabricTypes, productionPlanLines, productionPlans, products, series } from "@/db/schema";
import { getInventory } from "@/features/inventory/queries";
import { addQty, sumQty } from "@/features/inventory/summary";
import { nextPo } from "./draft";

/** `requested`: id jadwal, "baru", atau kosong untuk draft terakhir. */
export async function getDraftData(requested?: string) {
  const [inventory, plans, colorRows, seriesRows, specs] = await Promise.all([
    getInventory(),
    db
      .select({ id: productionPlans.id, poNumber: productionPlans.poNumber, planDate: productionPlans.planDate, status: productionPlans.status })
      .from(productionPlans)
      .orderBy(desc(productionPlans.planDate), desc(productionPlans.poNumber)),
    db
      .select({ id: colors.id, name: colors.name, hex: colors.hex, fabricCode: fabricTypes.code, active: colors.active })
      .from(colors)
      .innerJoin(fabricTypes, eq(fabricTypes.id, colors.fabricTypeId))
      .innerJoin(colorProducts, eq(colorProducts.colorId, colors.id))
      .innerJoin(products, and(eq(products.id, colorProducts.productId), eq(products.name, "Thobe")))
      .orderBy(asc(fabricTypes.sortOrder), asc(colors.sortOrder)),
    db
      .select({ id: series.id, name: series.name })
      .from(series)
      .innerJoin(products, and(eq(products.id, series.productId), eq(products.name, "Thobe")))
      .where(eq(series.kind, "diproduksi"))
      .orderBy(asc(series.sortOrder)),
    db.select({ code: fabricSpecs.code, status: fabricSpecs.status }).from(fabricSpecs),
  ]);

  const drafts = plans.filter((plan) => plan.status === "draft");
  const plan = requested === "baru" ? null : (drafts.find((item) => item.id === requested) ?? drafts[0] ?? null);
  const lines = plan
    ? await db
        .select({
          colorId: productionPlanLines.colorId,
          seriesId: productionPlanLines.seriesId,
          size: productionPlanLines.size,
          qty: productionPlanLines.qty,
        })
        .from(productionPlanLines)
        .innerJoin(products, and(eq(products.id, productionPlanLines.productId), eq(products.name, "Thobe")))
        .where(eq(productionPlanLines.planId, plan.id))
    : [];

  const stockByKey = new Map(inventory.rows.map((row) => [row.key, sumQty(addQty([row.rack, row.wip]))]));
  const yardsByColor = new Map(inventory.rows.map((row) => [`${row.fabricCode}:${row.colorName}`, row.fabricYards]));
  // Kain yang dihentikan atau masih dikembangkan tidak ditawarkan, kecuali sudah ada di jadwal ini.
  const closed = specs.filter((spec) => spec.status).map((spec) => spec.code);
  const planned = new Set(lines.map((line) => line.colorId));

  return {
    drafts: drafts.map(({ id, poNumber }) => ({ id, poNumber })),
    plan: plan ? { id: plan.id, poNumber: plan.poNumber, planDate: plan.planDate } : null,
    suggestedPo: nextPo(plans.map((item) => item.poNumber)),
    lines,
    sizes: inventory.sizes,
    series: seriesRows,
    colors: colorRows
      .filter((color) => planned.has(color.id) || (color.active && !closed.some((code) => color.fabricCode.startsWith(code))))
      .map((color) => ({
        ...color,
        yards: yardsByColor.get(`${color.fabricCode}:${color.name}`) ?? 0,
        stock: Object.fromEntries(seriesRows.map((item) => [item.id, stockByKey.get(`${item.id}:${color.id}`) ?? 0])),
      })),
    warning: inventory.rackIssue,
  };
}

export type DraftData = Awaited<ReturnType<typeof getDraftData>>;
