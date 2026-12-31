export type StockStatus =
  | "aman"
  | "menipis"
  | "cadangan"
  | "habis"
  | "tanpa_data"
  | "kosong";

export type ColorSummary =
  | "aman"
  | "menipis"
  | "cadangan"
  | "habis"
  | "tanpa_data"
  | "belum";

export function getStockStatus({
  hasPrimary,
  stock,
  min,
  hasBackup = false,
  backupStock = 0,
  counted = true,
}: {
  hasPrimary: boolean;
  stock: number;
  min: number;
  hasBackup?: boolean;
  backupStock?: number;
  /** Salah kalau material belum pernah punya catatan stok: sisa 0 berarti belum didata, bukan habis. */
  counted?: boolean;
}): StockStatus {
  if (!hasPrimary) return "kosong";
  if (!counted) return "tanpa_data";
  if (stock <= 0) {
    return hasBackup && backupStock > 0 ? "cadangan" : "habis";
  }
  if (stock < min) return "menipis";
  return "aman";
}

export function summarizeColorStatus(statuses: StockStatus[]): ColorSummary {
  if (statuses.includes("habis")) return "habis";
  if (statuses.includes("cadangan")) return "cadangan";
  if (statuses.includes("menipis")) return "menipis";
  if (statuses.includes("tanpa_data")) return "tanpa_data";
  if (statuses.includes("aman")) return "aman";
  return "belum";
}

export function colorSummaryLabel(summary: ColorSummary): string {
  switch (summary) {
    case "habis":
      return "Ada yang habis";
    case "cadangan":
      return "Pakai cadangan";
    case "menipis":
      return "Menipis";
    case "tanpa_data":
      return "Stok belum didata";
    case "belum":
      return "Belum diisi";
    default:
      return "Aman";
  }
}
