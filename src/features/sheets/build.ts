import { estimateShirts, yardsFor } from "../fabric/rules";
import { addQty, sumQty, type InventoryRow, type SizeQty } from "../inventory/summary";
import type { PlanStatus } from "@/db/schema";

export type SheetTone = "kain" | "rak" | "wip" | "gabung";

export type SheetColumn = {
  label: string;
  /** Angka: rata tengah, nol ditulis titik. */
  num?: boolean;
  /** Ikut dijumlahkan di baris TOTAL. */
  sum?: boolean;
  tone?: SheetTone;
  /** Disembunyikan di HP. */
  wide?: boolean;
};

export type Sheet = {
  label: string;
  columns: SheetColumn[];
  rows: { key: string; hex?: string; cells: (string | number)[] }[];
};

export type PlanLine = {
  id: string;
  poNumber: string;
  planDate: string;
  status: PlanStatus;
  product: string;
  series: string;
  size: string;
  colorName: string;
  hex: string;
  fabricCode: string;
  qty: number;
  cutDone: boolean;
  tailorName: string | null;
  sewingPaid: boolean;
  passed: number;
  rejected: number;
};

export type FabricStock = { colorName: string; hex: string; fabricCode: string; yards: number; rolls: number };

export type LineStatus = "Rencana" | "Belum dipotong" | "Sudah dipotong" | "Selesai";

export function lineStatus(line: Pick<PlanLine, "status" | "cutDone" | "qty" | "passed" | "rejected">): LineStatus {
  if (line.status === "draft" || line.status === "reserved") return "Rencana";
  if (line.status === "done" || line.passed + line.rejected >= line.qty) return "Selesai";
  return line.cutDone ? "Sudah dipotong" : "Belum dipotong";
}

const text = (label: string, wide = false): SheetColumn => ({ label, wide });
const number = (label: string, tone?: SheetTone, wide = false): SheetColumn => ({ label, num: true, sum: true, tone, wide });
const sizeColumns = (sizes: string[]) => sizes.map((size) => number(size));
const sizeCells = (sizes: string[], qty: SizeQty) => sizes.map((size) => qty[size] ?? 0);

/** Size yang dipakai saja, supaya kolom kosong tidak memenuhi layar. */
const usedSizes = (sizes: string[], items: SizeQty[]) => {
  const total = addQty(items);
  return sizes.filter((size) => total[size]);
};

/** A-02 (a) dan A-02 (b) satu jenis kain. */
const fabricFamily = (code: string) => code.replace(/\s*\(.*\)$/, "");

function groupBy<T>(items: T[], keyOf: (item: T) => string): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(keyOf(item), [...(groups.get(keyOf(item)) ?? []), item]);
  return [...groups];
}

const shirtsOnly = (rows: InventoryRow[]) => rows.filter((row) => sumQty(row.rack) + sumQty(row.wip) > 0);

export function buildRackSheets(inventory: InventoryRow[], sizes: string[]): Sheet[] {
  const rows = inventory.filter((row) => sumQty(row.rack) > 0);
  const used = usedSizes(sizes, rows.map((row) => row.rack));
  return [
    {
      label: "Stok rak",
      columns: [text("Warna"), text("Kode kain", true), text("Produk"), text("Kelompok series"), ...sizeColumns(used), number("Total", "rak")],
      rows: rows.map((row) => ({
        key: row.key,
        hex: row.hex,
        cells: [row.colorName, row.fabricCode, row.product, row.seriesGroup, ...sizeCells(used, row.rack), sumQty(row.rack)],
      })),
    },
  ];
}

export function buildWipSheets(inventory: InventoryRow[], sizes: string[]): Sheet[] {
  const rows = inventory.filter((row) => sumQty(row.wip) > 0);
  const sheet = (label: string, tone: SheetTone, pick: (row: InventoryRow) => SizeQty): Sheet => {
    const used = usedSizes(sizes, rows.map(pick));
    return {
      label,
      columns: [text("Warna"), text("Kode kain", true), text("Series"), ...sizeColumns(used), number("Total", tone)],
      rows: rows.map((row) => ({
        key: row.key,
        hex: row.hex,
        cells: [row.colorName, row.fabricCode, row.seriesGroup.split(" / ")[0]!, ...sizeCells(used, pick(row)), sumQty(pick(row))],
      })),
    };
  };
  return [
    sheet("WIP", "wip", (row) => row.wip),
    sheet("Proyeksi rak + WIP", "gabung", (row) => addQty([row.rack, row.wip])),
  ];
}

export function buildSummarySheets(inventory: InventoryRow[], fabric: FabricStock[], sizes: string[]): Sheet[] {
  const shirts = shirtsOnly(inventory);
  const bySize = (label: string, first: string, tone: SheetTone, groups: [string, SizeQty][]): Sheet => {
    const used = usedSizes(sizes, groups.map(([, qty]) => qty));
    return {
      label,
      columns: [text(first), ...sizeColumns(used), number("Total", tone)],
      rows: groups.map(([name, qty]) => ({ key: name, cells: [name, ...sizeCells(used, qty), sumQty(qty)] })),
    };
  };
  const total = (rows: InventoryRow[], place: "rack" | "wip") => addQty(rows.map((row) => row[place]));
  const thobe = groupBy(shirts.filter((row) => row.product === "Thobe"), (row) => fabricFamily(row.fabricCode));

  // Kain yang belum pernah didata tidak ikut dihitung.
  const stocked = groupBy(fabric, (item) => item.fabricCode).filter(([, items]) => items.some((item) => item.yards !== 0));
  const wipByColor = new Map(
    groupBy(shirts, (row) => `${row.fabricCode}:${row.colorName}`).map(([key, rows]) => [key, sumQty(total(rows, "wip"))]),
  );

  return [
    bySize("Baju di rak", "Produk", "rak", groupBy(shirts, (row) => row.product).map(([name, rows]) => [name, total(rows, "rack")])),
    bySize("Thobe per kain", "Jenis kain", "rak", thobe.map(([name, rows]) => [name, total(rows, "rack")])),
    {
      label: "Kain",
      columns: [text("Jenis kain"), number("Jumlah warna"), number("Jumlah roll"), number("Sisa yard", "kain"), number("Sisa baju")],
      rows: stocked.map(([code, items]) => ({
        key: code,
        cells: [
          code,
          items.length,
          items.reduce((sum, item) => sum + item.rolls, 0),
          items.reduce((sum, item) => sum + item.yards, 0),
          items.reduce((sum, item) => sum + estimateShirts(item.yards), 0),
        ],
      })),
    },
    bySize(
      "WIP per kain",
      "Jenis kain",
      "wip",
      thobe.map(([name, rows]): [string, SizeQty] => [name, total(rows, "wip")]).filter(([, qty]) => sumQty(qty) > 0),
    ),
    {
      label: "Kain dan WIP per warna",
      columns: [text("Warna"), text("Kode kain"), number("Roll"), number("Sisa yard", "kain"), number("Sisa baju"), number("WIP", "wip")],
      rows: stocked.flatMap(([code, items]) =>
        items.map((item) => ({
          key: `${code}:${item.colorName}`,
          hex: item.hex,
          cells: [item.colorName, code, item.rolls, item.yards, estimateShirts(item.yards), wipByColor.get(`${code}:${item.colorName}`) ?? 0],
        })),
      ),
    },
  ];
}

/** Rencana = jadwal yang belum dipotong. */
export function buildRecapSheets(inventory: InventoryRow[], lines: PlanLine[], fabric: FabricStock[]): Sheet[] {
  const planned = lines.filter((line) => ["Rencana", "Belum dipotong"].includes(lineStatus(line)));
  const keyOf = (item: { product: string; fabricCode: string; colorName: string }) =>
    `${item.product}|${item.fabricCode}|${item.colorName}`;
  const colorKey = (item: { fabricCode: string; colorName: string }) => `${item.fabricCode}|${item.colorName}`;

  const yards = new Map(fabric.map((item) => [colorKey(item), item.yards]));
  // Satu warna kain dipakai semua produk, jadi rencananya dikurangi per warna.
  const plannedYards = new Map(
    groupBy(planned, colorKey).map(([key, items]) => [key, items.reduce((sum, item) => sum + yardsFor(item.product, item.qty), 0)]),
  );
  const stock = new Map(groupBy(shirtsOnly(inventory), keyOf));
  const plans = new Map(groupBy(planned, keyOf));

  const rows = [...new Set([...stock.keys(), ...plans.keys()])].map((key) => {
    const items = stock.get(key) ?? [];
    const plan = plans.get(key) ?? [];
    const { product, colorName, fabricCode, hex } = (items[0] ?? plan[0])!;
    const rack = items.reduce((sum, row) => sum + sumQty(row.rack), 0);
    const wip = items.reduce((sum, row) => sum + sumQty(row.wip), 0);
    const plannedQty = plan.reduce((sum, line) => sum + line.qty, 0);
    const left = yards.get(colorKey({ fabricCode, colorName })) ?? 0;
    const after = left - (plannedYards.get(colorKey({ fabricCode, colorName })) ?? 0);
    return {
      key,
      hex,
      // Kain kurang ditulis minus, supaya kelihatan.
      cells: [colorName, fabricCode, product, rack, wip, plannedQty, rack + wip + plannedQty, estimateShirts(left), after < 0 ? -Math.max(1, estimateShirts(-after)) : estimateShirts(after)],
    };
  });

  return [
    {
      label: "Rekap",
      columns: [
        text("Warna"),
        text("Kode kain", true),
        text("Produk"),
        number("Di rak", "rak"),
        number("WIP", "wip"),
        number("Rencana"),
        number("Total nanti", "gabung"),
        // Tidak dijumlahkan: warna yang sama muncul di beberapa produk.
        { label: "Sisa kain (baju)", num: true, tone: "kain", wide: true },
        { label: "Sisa setelah rencana", num: true, tone: "kain" },
      ],
      rows,
    },
  ];
}

export function buildCuttingSheets(lines: PlanLine[]): Sheet[] {
  const columns: SheetColumn[] = [
    text("Warna"),
    text("Kode kain", true),
    text("Series"),
    text("Size"),
    number("Jumlah"),
    text("Status"),
    text("Penjahit"),
    text("Jahit dibayar"),
    number("Selesai"),
    number("Kain (yard)", "kain"),
  ];
  return groupBy(lines, (line) => line.poNumber).map(([poNumber, items]) => ({
    label: poNumber,
    columns,
    rows: items.map((line) => ({
      key: line.id,
      hex: line.hex,
      cells: [
        line.colorName,
        line.fabricCode,
        line.product === "Thobe" ? line.series : line.product,
        line.size,
        line.qty,
        lineStatus(line),
        line.tailorName ?? "-",
        line.sewingPaid ? "Sudah" : "-",
        line.passed,
        yardsFor(line.product, line.qty),
      ],
    })),
  }));
}
