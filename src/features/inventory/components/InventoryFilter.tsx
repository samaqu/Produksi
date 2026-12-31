"use client";

import { useState } from "react";
import { SearchInput } from "@/components/ui/controls";
import type { InventoryRow } from "../summary";
import styles from "./inventory.module.css";

export function useInventoryFilter(rows: InventoryRow[], products: string[]) {
  const [product, setProduct] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();

  const filtered = rows.filter(
    (row) =>
      (!product || row.product === product) &&
      `${row.colorName} ${row.fabricCode} ${row.colorCode} ${row.seriesGroup}`.toLowerCase().includes(needle),
  );

  const controls = (
    <div className={styles.filter}>
      <SearchInput
        placeholder="Cari warna, kain, atau series"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="scroller" role="group" aria-label="Saring produk">
        {[null, ...products].map((name) => (
          <button
            key={name ?? "semua"}
            type="button"
            className={`chip ${product === name ? "on" : ""}`}
            aria-pressed={product === name}
            onClick={() => setProduct(name)}
          >
            {name ?? "Semua produk"}
          </button>
        ))}
      </div>
    </div>
  );

  return { filtered, controls };
}
