import { expect, it } from "vitest";
import { matchOfficeStock, type OfficeVariant } from "../office";

const colors = [
  { id: "navy-b", name: "Navy", fabric: "B-01", products: ["Thobe"] },
  { id: "navy-c", name: "Navy", fabric: "C-01", products: ["Thobe"] },
  { id: "bean", name: "Coffee Bean", fabric: "A-02 (b)", products: ["Koko"] },
  { id: "jet", name: "Jetblack", fabric: "V-S-01", products: ["Vest"] },
];
const series = [
  { id: "jhr", name: "Jiharkah", product: "Thobe" },
  { id: "krm", name: "Karim", product: "Thobe" },
  { id: "koko", name: "Tanpa series", product: "Koko" },
  { id: "vest", name: "Tanpa series", product: "Vest" },
];

function variant(category: string, name: string, kain: string | null, extra: Partial<OfficeVariant> & { series?: string }): OfficeVariant {
  const { series: seriesName, ...rest } = extra;
  return {
    color: "default",
    size: "S",
    stock: 0,
    series_stock: 0,
    ...rest,
    products: { name, category, series: seriesName ?? null, jenis_kain: kain ? { name: kain } : null },
  };
}

it("mencocokkan warna, kain, dan series office", () => {
  const { rack, unmatched } = matchOfficeStock(
    [
      variant("Thobe", "Thobe Navy", "B-01", { series: "Jiharkah", stock: 9 }),
      variant("Thobe", "Thobe Navy C-01", "C-01", { series: "Jiharkah", stock: 3 }),
      variant("Thobe", "Thobe Navy", "B-01", { series: "Karim", series_stock: 1 }),
      variant("Koko", "Koko Tahsin Series Coffee Bean", "A-02", { color: "Coffe Bean", stock: 5 }),
      variant("Vest", "Vest Duha Series Jetblack", null, { color: "Jetblack", stock: 18 }),
    ],
    colors,
    series,
  );
  expect(unmatched).toEqual([]);
  expect(rack.map((row) => [row.colorId, row.seriesId, row.qty])).toEqual([
    ["navy-b", "jhr", 9],
    ["navy-c", "jhr", 3],
    ["navy-b", "krm", 1],
    ["bean", "koko", 5],
    ["jet", "vest", 18],
  ]);
});

it("melaporkan warna yang belum dikenal dan mengabaikan yang bukan baju", () => {
  const { rack, unmatched } = matchOfficeStock(
    [
      variant("Thobe", "Thobe Teal ", "B-01", { series: "Jiharkah", stock: 4 }),
      variant("Kabak", "Box Kabak", null, { stock: 400 }),
    ],
    colors,
    series,
  );
  expect(rack).toEqual([]);
  expect(unmatched).toEqual([{ name: "Thobe Teal", qty: 4 }]);
});
