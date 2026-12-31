import "server-only";

import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  colorProducts,
  colors,
  fabricTypes,
  planResults,
  productionPlanLines,
  productionPlans,
  products,
  series,
  sizes,
} from "@/db/schema";
import { getFabricStock } from "@/features/fabric/queries";
import { matchOfficeStock, type OfficeVariant } from "./office";
import { groupInventory, wipQty, type InventoryEntry, type InventoryRow } from "./summary";

export type InventoryData = {
  sizes: string[];
  products: string[];
  rows: InventoryRow[];
  /** Peringatan kalau angka rak tidak lengkap. */
  rackIssue: string | null;
};

/** Stok rak milik office. Null kalau office tidak bisa dibaca. */
async function getOfficeStock(): Promise<OfficeVariant[] | null> {
  const key = process.env.OFFICE_SUPABASE_KEY ?? "";
  const query = new URLSearchParams({
    select: "color,size,stock,series_stock,products!product_variants_product_id_fkey!inner(name,category,series,jenis_kain(name))",
    // Tanpa baris kosong, hasilnya jauh di bawah batas 1.000 baris per permintaan.
    or: "(stock.neq.0,series_stock.neq.0)",
  });
  try {
    const res = await fetch(`${process.env.OFFICE_SUPABASE_URL}/rest/v1/product_variants?${query}`, {
      headers: { apikey: key },
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) throw new Error(`Office menjawab ${res.status}`);
    return (await res.json()) as OfficeVariant[];
  } catch (error) {
    console.error("Stok office gagal dibaca", error);
    return null;
  }
}

export async function getInventory(): Promise<InventoryData> {
  const results = db
    .select({
      lineId: planResults.planLineId,
      passed: sql<number>`sum(${planResults.passQty})::int`.as("passed"),
      rejected:
        sql<number>`coalesce(sum(${planResults.defectQty}) filter (where ${planResults.defectAction} = 'reject'), 0)::int`.as(
          "rejected",
        ),
    })
    .from(planResults)
    .groupBy(planResults.planLineId)
    .as("results");

  const [office, lineRows, colorRows, seriesRows, sizeRows, fabricRows] = await Promise.all([
    getOfficeStock(),
    db
      .select({
        seriesId: productionPlanLines.seriesId,
        colorId: productionPlanLines.colorId,
        size: productionPlanLines.size,
        qty: productionPlanLines.qty,
        passed: sql<number>`coalesce(${results.passed}, 0)`,
        rejected: sql<number>`coalesce(${results.rejected}, 0)`,
      })
      .from(productionPlanLines)
      .innerJoin(productionPlans, eq(productionPlans.id, productionPlanLines.planId))
      .leftJoin(results, eq(results.lineId, productionPlanLines.id))
      .where(and(eq(productionPlans.status, "running"), eq(productionPlanLines.cutDone, true))),
    db
      .select({
        id: colors.id,
        name: colors.name,
        code: colors.colorCode,
        hex: colors.hex,
        sort: colors.sortOrder,
        fabric: fabricTypes.code,
        products: sql<string[]>`array(select ${products.name} from ${colorProducts} join ${products} on ${products.id} = ${colorProducts.productId} where ${colorProducts.colorId} = ${colors.id})`,
      })
      .from(colors)
      .innerJoin(fabricTypes, eq(fabricTypes.id, colors.fabricTypeId)),
    db
      .select({
        id: series.id,
        name: series.name,
        parentId: series.parentSeriesId,
        sort: series.sortOrder,
        product: products.name,
        productSort: products.sortOrder,
      })
      .from(series)
      .innerJoin(products, eq(products.id, series.productId))
      .orderBy(products.sortOrder, series.sortOrder),
    db.select({ label: sizes.label }).from(sizes).orderBy(sizes.sortOrder),
    getFabricStock(),
  ]);

  const { rack: rackRows, unmatched } = matchOfficeStock(office ?? [], colorRows, seriesRows);
  const yardsByColor = new Map(fabricRows.map((row) => [row.colorId, row.yards]));
  const colorById = new Map(colorRows.map((color) => [color.id, color]));
  const seriesById = new Map(seriesRows.map((item) => [item.id, item]));

  const entries: { order: number[]; entry: InventoryEntry }[] = [];
  const add = (place: "rack" | "wip", row: { seriesId: string; colorId: string; size: string }, qty: number) => {
    const color = colorById.get(row.colorId);
    const own = seriesById.get(row.seriesId);
    if (!color || !own) return;
    const parent = (own.parentId && seriesById.get(own.parentId)) || own;
    const entry = {
      key: `${parent.id}:${color.id}`,
      product: parent.product,
      colorName: color.name,
      colorCode: color.code,
      hex: color.hex,
      fabricCode: color.fabric,
      fabricYards: yardsByColor.get(color.id) ?? 0,
      seriesGroup: [parent, ...seriesRows.filter((item) => item.parentId === parent.id)]
        .map((item) => item.name)
        .join(" / "),
      size: row.size,
      place,
      qty,
    };
    entries.push({ order: [color.sort, parent.productSort, parent.sort], entry });
  };
  for (const row of rackRows) add("rack", row, row.qty);
  for (const row of lineRows) add("wip", row, wipQty(row));
  entries.sort((a, b) => a.order[0]! - b.order[0]! || a.order[1]! - b.order[1]! || a.order[2]! - b.order[2]!);

  // Warna yang cuma punya kain tetap satu baris, supaya total kain di dashboard lengkap.
  const used = new Set([...rackRows, ...lineRows].map((row) => row.colorId));
  const fabricOnly: InventoryRow[] = fabricRows
    .filter((row) => row.yards > 0 && !used.has(row.colorId))
    .map((row) => ({
      key: `kain:${row.colorId}`,
      product: "-",
      colorName: row.colorName,
      colorCode: row.colorCode,
      hex: row.hex,
      fabricCode: row.fabricCode,
      fabricYards: row.yards,
      seriesGroup: "Tanpa series",
      rack: {},
      wip: {},
    }));

  // Size yang belum ada di master (misalnya 3XL) tetap tampil, supaya jumlahnya tidak hilang diam-diam.
  const labels = [...new Set([...sizeRows.map((row) => row.label), ...entries.map(({ entry }) => entry.size)])];

  return {
    sizes: labels,
    products: [...new Set(seriesRows.map((row) => row.product))],
    rows: [...groupInventory(entries.map(({ entry }) => entry)), ...fabricOnly],
    rackIssue: !office
      ? "Stok office sedang tidak bisa dibaca, jadi angka rak kosong. Coba muat ulang sebentar lagi."
      : unmatched.length > 0
        ? `Belum terhitung karena warnanya belum ada di Katalog Warna: ${unmatched.map((item) => `${item.name} (${item.qty} pcs)`).join(", ")}.`
        : null,
  };
}
