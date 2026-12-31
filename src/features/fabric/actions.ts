"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db/client";
import { colors, fabricMovements } from "@/db/schema";
import { denyUnlessInput, requireUser } from "@/features/auth/session";
import { formatQty } from "@/lib/format";
import { fabricMovementSchema } from "./rules";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function recordFabric(input: unknown): Promise<ActionResult> {
  const denied = await denyUnlessInput();
  if (denied) return denied;

  const parsed = fabricMovementSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Isian belum lengkap" };
  }
  const { kind, colorId, date, yards, rolls, note } = parsed.data;
  const createdBy = (await requireUser()).id;

  try {
    return await db.transaction(async (tx): Promise<ActionResult> => {
      // Kunci warna supaya dua orang yang mencatat keluar bersamaan tidak membuat stok minus.
      const [color] = await tx.select({ id: colors.id }).from(colors).where(eq(colors.id, colorId)).for("update");
      if (!color) return { ok: false, error: "Warna tidak ditemukan." };

      if (kind === "out") {
        const [stock] = await tx
          .select({
            yards: sql<number>`coalesce(sum(${fabricMovements.yards}), 0)::float`,
            rolls: sql<number>`coalesce(sum(${fabricMovements.rolls}), 0)::int`,
          })
          .from(fabricMovements)
          .where(eq(fabricMovements.colorId, colorId));
        if (!stock || yards > stock.yards || rolls > stock.rolls) {
          return {
            ok: false,
            error: `Kain tidak cukup. Sisa ${formatQty(stock?.yards)} yard, ${formatQty(stock?.rolls)} roll.`,
          };
        }
      }

      const sign = kind === "in" ? 1 : -1;
      await tx.insert(fabricMovements).values({
        colorId,
        kind,
        yards: sign * yards,
        rolls: sign * rolls,
        note: note || null,
        occurredAt: date,
        createdBy,
      });
      revalidatePath("/kain");
      revalidatePath("/stok");
      return { ok: true };
    });
  } catch {
    return { ok: false, error: "Gagal menyimpan stok kain." };
  }
}
