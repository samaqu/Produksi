import { z } from "zod";

/** Nomor PO boleh diketik angkanya saja, seperti di sheet. */
export function normalizePo(value: string): string {
  const text = value.trim().replace(/\s+/g, " ").toUpperCase();
  return /^\d+$/.test(text) ? `PO ${text}` : text;
}

export function nextPo(numbers: string[]): string {
  const values = numbers.map((value) => Number(/^PO (\d+)$/.exec(value)?.[1] ?? 0));
  const highest = Math.max(0, ...values);
  return highest ? `PO ${highest + 1}` : "";
}

export const draftSchema = z.object({
  planId: z.uuid().nullable(),
  poNumber: z.string().transform(normalizePo).pipe(z.string().min(1, "No. PO wajib diisi").max(30, "No. PO terlalu panjang")),
  planDate: z.iso.date("Tanggal tidak valid"),
  cells: z
    .array(
      z.object({
        colorId: z.uuid(),
        seriesId: z.uuid(),
        size: z.string().min(1).max(10),
        qty: z.number().int("Jumlah harus angka bulat").min(1).max(9_999, "Jumlah terlalu besar"),
      }),
    )
    .min(1, "Isi jumlah pcs dulu, minimal satu kotak")
    .max(2_000),
});

export const cellKey = (cell: { colorId: string; seriesId: string; size: string }) => `${cell.colorId}|${cell.seriesId}|${cell.size}`;

type Cell = { colorId: string; seriesId: string; size: string; qty: number; sortOrder: number };

/** Membandingkan isian dengan baris tersimpan, supaya penjahit dan centang di baris lama tetap utuh. */
export function diffCells(saved: (Cell & { id: string })[], cells: Cell[]) {
  const byKey = new Map(saved.map((line) => [cellKey(line), line]));
  const wanted = new Set(cells.map(cellKey));
  return {
    insert: cells.filter((cell) => !byKey.has(cellKey(cell))),
    update: cells.flatMap(({ qty, sortOrder, ...cell }) => {
      const line = byKey.get(cellKey(cell));
      return line && (line.qty !== qty || line.sortOrder !== sortOrder) ? [{ id: line.id, qty, sortOrder }] : [];
    }),
    remove: saved.filter((line) => !wanted.has(cellKey(line))).map((line) => line.id),
  };
}
