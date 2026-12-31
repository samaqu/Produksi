// Buat akun atau reset password. Password acak ditulis ke file, tidak ditampilkan.
// npm run user:login -- <nama> <email> <admin|owner|viewer> <file-output>
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import { db, pool } from "../src/db/client";
import { sessions, users, type UserRole } from "../src/db/schema";
import { hashPassword } from "../src/features/auth/password";

async function main() {
  const [name, rawEmail, role, file] = process.argv.slice(2);
  if (!name || !rawEmail?.includes("@") || !["admin", "owner", "viewer"].includes(role ?? "") || !file) {
    throw new Error("Pakai: npm run user:login -- <nama> <email> <admin|owner|viewer> <file-output>");
  }

  const email = rawEmail.trim().toLowerCase();
  const password = randomBytes(12).toString("base64url");
  const values = {
    email,
    role: role as UserRole,
    passwordHash: await hashPassword(password),
    failedLogins: 0,
    lockedUntil: null,
    active: true,
  };

  await db.transaction(async (tx) => {
    const existing = await tx.select({ id: users.id }).from(users).where(eq(users.name, name));
    if (existing.length > 1) throw new Error(`Ada ${existing.length} user bernama ${name}.`);
    if (existing[0]) {
      await tx.update(users).set(values).where(eq(users.id, existing[0].id));
      await tx.delete(sessions).where(eq(sessions.userId, existing[0].id));
    } else {
      await tx.insert(users).values({ ...values, name, initials: name.slice(0, 2).toUpperCase() });
    }
    // Gagal menulis file membatalkan transaksi, jadi password tidak pernah berubah tanpa tercatat.
    writeFileSync(file, `Dashboard: SAMAQU Produksi\nHalaman login: https://produksi.samaqu.id/login\nEmail: ${email}\nPassword: ${password}\n`, { flag: "wx" });
  });
  await pool.end();
  console.log(`Akun ${email} siap. Password ada di ${file}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
