import { expect, test } from "vitest";
import { diffCells, nextPo, normalizePo } from "../draft";

test("nomor PO boleh angka saja dan nomor berikutnya diusulkan", () => {
  expect(normalizePo(" 26010 ")).toBe("PO 26010");
  expect(normalizePo("po  26010")).toBe("PO 26010");
  expect(nextPo(["PO 26008", "PO 26009", "SAMPEL"])).toBe("PO 26010");
  expect(nextPo([])).toBe("");
});

test("simpan ulang hanya menyentuh baris yang berubah", () => {
  const cell = (size: string, qty: number, sortOrder: number) => ({ colorId: "c", seriesId: "s", size, qty, sortOrder });
  const saved = [
    { id: "1", ...cell("S", 5, 1) },
    { id: "2", ...cell("M", 5, 2) },
    { id: "3", ...cell("L", 5, 3) },
  ];
  expect(diffCells(saved, [cell("S", 5, 1), cell("M", 9, 2), cell("XL", 4, 4)])).toEqual({
    insert: [cell("XL", 4, 4)],
    update: [{ id: "2", qty: 9, sortOrder: 2 }],
    remove: ["3"],
  });
});
