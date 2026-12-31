"use server";

import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { verifyPassword } from "./password";
import { createSession, destroySession } from "./session";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1).max(200),
  password: z.string().min(1).max(200),
});

export type LoginState = { error: string; email: string } | null;

export async function login(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: "Isi email dan password dulu.", email: String(formData.get("email") ?? "") };
  }
  const { email, password } = parsed.data;

  // Percobaan dihitung sebelum password dicek, supaya banyak permintaan sekaligus tetap kena batas.
  // shortcut: batas per akun, bukan per IP; orang lain bisa mengunci akun 15 menit. Tambah batas per IP kalau disalahgunakan.
  const [user] = await db
    .update(users)
    .set({
      failedLogins: sql`${users.failedLogins} + 1`,
      lockedUntil: sql`case when ${users.failedLogins} + 1 >= 10 then now() + interval '15 minutes' end`,
    })
    .where(
      and(
        eq(users.email, email),
        eq(users.active, true),
        or(isNull(users.lockedUntil), lt(users.lockedUntil, sql`now()`)),
      ),
    )
    .returning({ id: users.id, passwordHash: users.passwordHash });

  if (!(await verifyPassword(password, user?.passwordHash)) || !user) {
    return {
      error: "Email atau password salah. Setelah 10 kali salah, akun dikunci 15 menit.",
      email,
    };
  }

  await db.update(users).set({ failedLogins: 0, lockedUntil: null }).where(eq(users.id, user.id));
  await createSession(user.id);
  redirect("/");
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect("/login");
}
