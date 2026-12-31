export type SizeQty = Record<string, number>;

export type InventoryRow = {
  key: string;
  product: string;
  colorName: string;
  colorCode: string;
  hex: string;
  fabricCode: string;
  /** Sisa kain warna ini; sama di semua series, jadi jangan dijumlahkan per baris. */
  fabricYards: number;
  /** Series induk beserta turunannya, karena stoknya berbagi. */
  seriesGroup: string;
  rack: SizeQty;
  wip: SizeQty;
};

export type InventoryEntry = Omit<InventoryRow, "rack" | "wip"> & {
  size: string;
  place: "rack" | "wip";
  qty: number;
};

export function sumQty(value: SizeQty): number {
  return Object.values(value).reduce((total, qty) => total + qty, 0);
}

export function addQty(items: SizeQty[]): SizeQty {
  const total: SizeQty = {};
  for (const item of items) {
    for (const [size, qty] of Object.entries(item)) total[size] = (total[size] ?? 0) + qty;
  }
  return total;
}

/** Yang dipotong tapi belum masuk rak. Defect yang diperbaiki masih WIP, yang reject tidak. */
export function wipQty(line: { qty: number; passed: number; rejected: number }): number {
  return Math.max(0, line.qty - line.passed - line.rejected);
}

export function groupInventory(entries: InventoryEntry[]): InventoryRow[] {
  const rows = new Map<string, InventoryRow>();
  for (const { size, place, qty, ...info } of entries) {
    if (qty === 0) continue;
    const row = rows.get(info.key) ?? { ...info, rack: {}, wip: {} };
    row[place][size] = (row[place][size] ?? 0) + qty;
    rows.set(info.key, row);
  }
  return [...rows.values()];
}
