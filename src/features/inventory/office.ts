export type OfficeVariant = {
  color: string;
  size: string;
  stock: number;
  /** Stok yang khusus satu series turunan, misalnya sudah dipasang kancing. */
  series_stock: number | null;
  products: {
    name: string;
    category: string;
    series: string | null;
    jenis_kain: { name: string } | null;
  };
};

export type RackRow = { seriesId: string; colorId: string; size: string; qty: number };

/** Ejaan di office yang berbeda dengan Katalog Warna. */
const SPELLING: Record<string, string> = {
  "coffe bean": "coffee bean",
  "dark chocolate": "dark choco",
};

function colorNameOf({ color, products: { name, category, jenis_kain } }: OfficeVariant): string {
  // Thobe menyimpan warna di nama produk ("Thobe Navy C-01"), kategori lain di variannya.
  const raw = color === "default" ? name.replace(category, "").replace(jenis_kain?.name ?? "", "") : color;
  const key = raw.trim().toLowerCase();
  return SPELLING[key] ?? key;
}

/** Yang tidak dikenali dikembalikan terpisah, supaya stoknya tidak hilang diam-diam. */
export function matchOfficeStock(
  variants: OfficeVariant[],
  colors: { id: string; name: string; fabric: string; products: string[] }[],
  series: { id: string; name: string; product: string }[],
): { rack: RackRow[]; unmatched: { name: string; qty: number }[] } {
  const productNames = new Set(series.map((item) => item.product));
  const rack: RackRow[] = [];
  const unmatched = new Map<string, number>();

  for (const variant of variants) {
    const { category, name, series: seriesName, jenis_kain } = variant.products;
    const qty = variant.stock + (variant.series_stock ?? 0);
    // Cover, kabak, dan jasa bukan baju.
    if (qty === 0 || !productNames.has(category)) continue;

    const colorName = colorNameOf(variant);
    // Office menulis A-02, di sini dipecah jadi A-02 (a) dan A-02 (b).
    const color = colors.find(
      (item) =>
        item.name.toLowerCase() === colorName &&
        (jenis_kain ? item.fabric.startsWith(jenis_kain.name) : item.products.includes(category)),
    );
    const own = series.find((item) => item.product === category && item.name === (seriesName ?? "Tanpa series"));
    if (color && own) rack.push({ seriesId: own.id, colorId: color.id, size: variant.size, qty });
    else unmatched.set(name.trim(), (unmatched.get(name.trim()) ?? 0) + qty);
  }

  return { rack, unmatched: [...unmatched].map(([name, qty]) => ({ name, qty })) };
}
