"use server";

import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db/client";
import { planResults, productionPlanLines, productionPlans } from "@/db/schema";
import { denyUnlessInput, requireUser } from "@/features/auth/session";
import { recordResultPass } from "@/features/stock/ledger";
import { checkFinishing, finishBatchSchema } from "./rules";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function finishBatch(input: unknown): Promise<ActionResult> {
  const denied = await denyUnlessInput();
  if (denied) return denied;

  const parsed = finishBatchSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Isian belum lengkap" };
  }
  const { planId, colorId, size, items, note } = parsed.data;
  const actorId = (await requireUser()).id;

  try {
    return await db.transaction(async (tx): Promise<ActionResult> => {
      const [plan] = await tx
        .select({ poNumber: productionPlans.poNumber, status: productionPlans.status })
        .from(productionPlans)
        .where(eq(productionPlans.id, planId));
      if (plan?.status !== "running") return { ok: false, error: "Jadwal ini tidak sedang berjalan." };

      // Baris dikunci, supaya dua orang yang mencentang bersamaan tidak memasukkan stok dua kali.
      const lines = await tx
        .select({
          id: productionPlanLines.id,
          seriesId: productionPlanLines.seriesId,
          qty: productionPlanLines.qty,
        })
        .from(productionPlanLines)
        .where(
          and(
            eq(productionPlanLines.planId, planId),
            eq(productionPlanLines.colorId, colorId),
            eq(productionPlanLines.size, size),
            eq(productionPlanLines.cutDone, true),
          ),
        )
        .orderBy(asc(productionPlanLines.id))
        .for("update");
      if (lines.length === 0) return { ok: false, error: "Baris jadwal tidak ditemukan." };

      const received = await tx
        .select({
          lineId: planResults.planLineId,
          total: sql<number>`sum(${planResults.passQty} + ${planResults.defectQty})::int`,
        })
        .from(planResults)
        .where(inArray(planResults.planLineId, lines.map((line) => line.id)))
        .groupBy(planResults.planLineId);
      const receivedByLine = new Map(received.map((row) => [row.lineId, row.total]));
      const remaining = new Map(
        lines.map((line) => [line.id, line.qty - (receivedByLine.get(line.id) ?? 0)]),
      );

      const check = checkFinishing(remaining, items, note);
      if (!check.ok) return check;

      const now = new Date();
      for (const item of items) {
        if (item.qty === 0) continue;
        const line = lines.find((row) => row.id === item.lineId)!;
        await tx.insert(planResults).values({
          planLineId: line.id,
          receivedAt: now,
          passQty: item.qty,
          note: note || null,
          createdBy: actorId,
        });
        await recordResultPass(tx, {
          planId,
          poNumber: plan.poNumber,
          seriesId: line.seriesId,
          colorId,
          size,
          passQty: item.qty,
          actorId,
          occurredAt: now,
        });
      }
      for (const path of ["/finishing", "/jadwal", "/stok", "/stok-size", "/aksesoris"]) revalidatePath(path);
      return { ok: true };
    });
  } catch {
    return { ok: false, error: "Gagal menyimpan Cek Finishing." };
  }
}
