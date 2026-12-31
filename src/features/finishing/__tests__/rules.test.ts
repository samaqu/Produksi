import { expect, it } from "vitest";
import { checkFinishing } from "../rules";

const left = new Map([["jiharkah", 4], ["nahawand", 6]]);

it("menerima satu warna dan size yang turun lengkap", () => {
  expect(checkFinishing(left, [{ lineId: "jiharkah", qty: 4 }, { lineId: "nahawand", qty: 6 }], "").ok).toBe(true);
});

it("turun sebagian wajib catatan, termasuk kalau satu series ketinggalan", () => {
  const partial = [{ lineId: "jiharkah", qty: 4 }];
  expect(checkFinishing(left, partial, " ").ok).toBe(false);
  expect(checkFinishing(left, partial, "Urgent, disetujui Surya, sisa besok").ok).toBe(true);
});

it("menolak lebih dari sisa, kosong, dobel, dan baris asing", () => {
  expect(checkFinishing(left, [{ lineId: "jiharkah", qty: 5 }], "urgent").ok).toBe(false);
  expect(checkFinishing(left, [{ lineId: "jiharkah", qty: 0 }], "urgent").ok).toBe(false);
  expect(checkFinishing(left, [{ lineId: "jiharkah", qty: 3 }, { lineId: "jiharkah", qty: 3 }], "urgent").ok).toBe(false);
  expect(checkFinishing(left, [{ lineId: "lain", qty: 1 }], "urgent").ok).toBe(false);
});
