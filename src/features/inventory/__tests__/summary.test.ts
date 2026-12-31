import { expect, it } from "vitest";
import { addQty, groupInventory, sumQty, wipQty, type InventoryEntry } from "../summary";

const info = {
  key: "a",
  product: "Thobe",
  colorName: "Superblack",
  colorCode: "14",
  hex: "#000000",
  fabricCode: "B-01",
  fabricYards: 100,
  seriesGroup: "Jiharkah/Imron/Bayati",
};

it("menggabungkan rak dan WIP per size, termasuk series turunan", () => {
  const entries: InventoryEntry[] = [
    { ...info, size: "S", place: "rack", qty: 10 },
    { ...info, size: "S", place: "rack", qty: 2 },
    { ...info, size: "S", place: "wip", qty: 15 },
    { ...info, size: "M", place: "wip", qty: 0 },
  ];
  const [row] = groupInventory(entries);
  expect(row).toMatchObject({ rack: { S: 12 }, wip: { S: 15 } });
  expect(addQty([row!.rack, row!.wip])).toEqual({ S: 27 });
  expect(sumQty(row!.wip)).toBe(15);
});

it("WIP berkurang oleh yang lolos dan reject, dan tidak pernah minus", () => {
  expect(wipQty({ qty: 20, passed: 12, rejected: 1 })).toBe(7);
  expect(wipQty({ qty: 5, passed: 6, rejected: 0 })).toBe(0);
});
