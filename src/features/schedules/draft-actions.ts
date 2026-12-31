"use server";

import { and, asc, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db/client";
import { colorProducts, colors, fabricTypes, productionPlanLines, productionPlans, products, series, sizes } from "@/db/schema";
import { denyUnlessInput, requireUser } from "@/features/auth/session";
import { diffCells, draftSchema } from "./draft";

export type SaveDraftResult = { ok: true; planId: string } | { ok: false; error: string };

export async function saveDraft(input: unknown): Promise<SaveDraftResult> {
  const denied = await denyUnlessInput();
  if (denied) return denied;

  const parsed = draftSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Isian belum lengkap" };
  const { planId, poNumber, planDate, cells } = parsed.data;
  const createdBy = (await requireUser()).id;

  try {
    const result = await db.transaction(async (tx): Promise<SaveDraftResult> => {
      const [thobe] = await tx.select({ id: products.id }).from(products).where(eq(products.name, "Thobe"));
      if (!thobe) return { ok: false, error: "Produk Thobe tidak ditemukan." };

      const seriesRows = await tx
        .select({ id: series.id })
        .from(series)
        .where(and(eq(series.productId, thobe.id), eq(series.kind, "diproduksi")))
        .orderBy(asc(series.sortOrder));
      const colorRows = await tx
        .select({ id: colors.id })
        .from(colors)
        .innerJoin(colorProducts, and(eq(colorProducts.colorId, colors.id), eq(colorProducts.productId, thobe.id)))
        .innerJoin(fabricTypes, eq(fabricTypes.id, colors.fabricTypeId))
        .orderBy(asc(fabricTypes.sortOrder), asc(colors.sortOrder));
      const sizeRows = await tx.select({ label: sizes.label }).from(sizes).orderBy(asc(sizes.sortOrder));

      const seriesAt = new Map(seriesRows.map((row, index) => [row.id, index]));
      const colorAt = new Map(colorRows.map((row, index) => [row.id, index]));
      const sizeAt = new Map(sizeRows.map((row, index) => [row.label, index]));
      if (cells.some((cell) => !seriesAt.has(cell.seriesId) || !colorAt.has(cell.colorId) || !sizeAt.has(cell.size))) {
        return { ok: false, error: "Ada warna, series, atau size yang sudah berubah. Muat ulang halaman ini." };
      }

      const [taken] = await tx
        .select({ id: productionPlans.id })
        .from(productionPlans)
        .where(and(eq(productionPlans.poNumber, poNumber), planId ? ne(productionPlans.id, planId) : undefined));
      if (taken) return { ok: false, error: `${poNumber} sudah dipakai jadwal lain.` };

      let id = planId;
      if (id) {
        const [plan] = await tx
          .select({ status: productionPlans.status })
          .from(productionPlans)
          .where(eq(productionPlans.id, id))
          .for("update");
        if (!plan) return { ok: false, error: "Jadwal tidak ditemukan." };
        if (plan.status !== "draft") return { ok: false, error: "Jadwal ini sudah disetujui, jadi tidak bisa diubah lagi dari sini." };
        await tx.update(productionPlans).set({ poNumber, planDate }).where(eq(productionPlans.id, id));
      } else {
        const [plan] = await tx.insert(productionPlans).values({ poNumber, planDate, createdBy }).returning({ id: productionPlans.id });
        id = plan!.id;
      }

      const saved = await tx
        .select({
          id: productionPlanLines.id,
          colorId: productionPlanLines.colorId,
          seriesId: productionPlanLines.seriesId,
          size: productionPlanLines.size,
          qty: productionPlanLines.qty,
          sortOrder: productionPlanLines.sortOrder,
        })
        .from(productionPlanLines)
        .where(and(eq(productionPlanLines.planId, id), eq(productionPlanLines.productId, thobe.id)));
      const { insert, update, remove } = diffCells(
        saved,
        // Urut per size, lalu warna, lalu series, seperti Jadwal Cetak.
        cells.map((cell) => ({
          ...cell,
          sortOrder: sizeAt.get(cell.size)! * 10_000 + colorAt.get(cell.colorId)! * 10 + seriesAt.get(cell.seriesId)!,
        })),
      );

      if (remove.length > 0) await tx.delete(productionPlanLines).where(inArray(productionPlanLines.id, remove));
      for (const { id: lineId, ...values } of update) {
        await tx.update(productionPlanLines).set(values).where(eq(productionPlanLines.id, lineId));
      }
      if (insert.length > 0) {
        await tx.insert(productionPlanLines).values(insert.map((cell) => ({ ...cell, planId: id, productId: thobe.id })));
      }
      return { ok: true, planId: id };
    });
    if (result.ok) revalidatePath("/", "layout");
    return result;
  } catch {
    return { ok: false, error: "Gagal menyimpan jadwal." };
  }
}
