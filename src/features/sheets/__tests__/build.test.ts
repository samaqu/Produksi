import { expect, test } from "vitest";
import type { InventoryRow } from "@/features/inventory/summary";
import { buildRecapSheets, buildSummarySheets, lineStatus, type PlanLine } from "../build";

const row = (over: Partial<InventoryRow>): InventoryRow => ({
  key: "k", product: "Thobe", colorName: "Navy", colorCode: "", hex: "#000", fabricCode: "B-01", fabricYards: 31,
  seriesGroup: "Jiharkah / Imron", rack: {}, wip: {}, ...over,
});
const line = (over: Partial<PlanLine>): PlanLine => ({
  id: "l", poNumber: "PO 1", planDate: "2026-12-30", status: "draft", product: "Thobe", series: "Jiharkah", size: "S",
  colorName: "Navy", hex: "#000", fabricCode: "B-01", qty: 4, cutDone: false, tailorName: null, sewingPaid: false, passed: 0, rejected: 0, ...over,
});
const fabric = [{ colorName: "Navy", hex: "#000", fabricCode: "B-01", yards: 31, rolls: 1 }];

test("status baris mengikuti jadwal, potong, dan hasil", () => {
  expect(lineStatus(line({}))).toBe("Rencana");
  expect(lineStatus(line({ status: "running" }))).toBe("Belum dipotong");
  expect(lineStatus(line({ status: "running", cutDone: true, passed: 3 }))).toBe("Sudah dipotong");
  expect(lineStatus(line({ status: "running", cutDone: true, passed: 3, rejected: 1 }))).toBe("Selesai");
});

test("rencana memotong sisa kain sekali per warna, juga untuk warna yang belum punya stok", () => {
  const inventory = [row({ rack: { S: 2 } }), row({ key: "k2", seriesGroup: "Nahawand", wip: { M: 3 } })];
  const lines = [line({}), line({ id: "cut", status: "running", cutDone: true, qty: 9 }), line({ id: "new", colorName: "Teal", qty: 2 })];
  const [sheet] = buildRecapSheets(inventory, lines, fabric);
  expect(sheet!.rows.map((item) => item.cells)).toEqual([
    ["Navy", "B-01", "Thobe", 2, 3, 4, 9, 10, 6],
    ["Teal", "B-01", "Thobe", 0, 0, 2, 2, 0, -2],
  ]);
});

test("ringkasan menggabung A-02 (a) dan (b), dan melewati kain yang belum didata", () => {
  const inventory = [row({ fabricCode: "A-02 (a)", rack: { S: 1 } }), row({ key: "b", fabricCode: "A-02 (b)", rack: { S: 2 } })];
  const sheets = buildSummarySheets(inventory, [...fabric, { colorName: "Beige", hex: "#fff", fabricCode: "C-01", yards: 0, rolls: 0 }], ["S", "M"]);
  expect(sheets[1]!.rows.map((item) => item.cells)).toEqual([["A-02", 3, 3]]);
  expect(sheets[2]!.rows.map((item) => item.cells[0])).toEqual(["B-01"]);
});
