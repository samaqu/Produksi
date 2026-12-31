import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db/client";
import { sessions, users } from "@/db/schema";
import {
  ROLE_LABEL,
  canInput,
  canManageSettings,
  type CurrentUser,
} from "./current-user";

const COOKIE = "samaqu_session";
const MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("hex");
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db.insert(sessions).values({
    tokenHash: hashToken(token),
    userId,
    expiresAt: new Date(Date.now() + MAX_AGE_SECONDS * 1000),
  });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  store.delete(COOKIE);
}

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [user] = await db
    .select({ id: users.id, name: users.name, initials: users.initials, role: users.role })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(
      and(
        eq(sessions.tokenHash, hashToken(token)),
        gt(sessions.expiresAt, new Date()),
        eq(users.active, true),
      ),
    )
    .limit(1);
  return user ? { ...user, roleLabel: ROLE_LABEL[user.role] } : null;
});

/** Wajib dipanggil di setiap halaman: layout tidak selalu dijalankan ulang saat pindah halaman. */
export async function requireUser(): Promise<CurrentUser> {
  return (await getCurrentUser()) ?? redirect("/login");
}

type Denied = { ok: false; error: string };

/** Wajib di awal setiap server action, karena action bisa dipanggil langsung tanpa membuka halamannya. */
export async function denyUnlessInput(): Promise<Denied | null> {
  const user = await requireUser();
  return canInput(user.role) ? null : { ok: false, error: "Akun ini hanya bisa melihat data." };
}

export async function denyUnlessSettings(): Promise<Denied | null> {
  const user = await requireUser();
  return canManageSettings(user.role)
    ? null
    : { ok: false, error: "Hanya admin yang bisa mengubah pengaturan." };
}
