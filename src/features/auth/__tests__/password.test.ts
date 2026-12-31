import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "../password";

describe("password login", () => {
  it("menerima password yang benar dan menolak yang salah", async () => {
    const hash = await hashPassword("rahasia-123");
    expect(hash).not.toContain("rahasia-123");
    expect(await verifyPassword("rahasia-123", hash)).toBe(true);
    expect(await verifyPassword("rahasia-124", hash)).toBe(false);
  });

  it("menolak akun tanpa password", async () => {
    expect(await verifyPassword("", null)).toBe(false);
    expect(await verifyPassword("apa saja", undefined)).toBe(false);
  });
});
