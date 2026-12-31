import "server-only";

import { desc, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { colors, fabricMovements, fabricTypes, users } from "@/db/schema";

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

export async function getFabricData() {
  const [stock, history] = await Promise.all([
    getFabricStock(),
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
  return { stock, history };
}

export type FabricData = Awaited<ReturnType<typeof getFabricData>>;
