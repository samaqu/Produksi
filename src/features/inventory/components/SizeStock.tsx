"use client";

import { useState } from "react";
import { MobileSectionNav } from "@/components/shell/MobileSectionNav";
import { STOCK_SECTIONS } from "@/components/shell/stock-sections";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, EmptyState, Note } from "@/components/ui/primitives";
import { formatQty } from "@/lib/format";
import type { InventoryData } from "../queries";
import { addQty, sumQty, type InventoryRow, type SizeQty } from "../summary";
import { useInventoryFilter } from "./InventoryFilter";
import styles from "./sheet.module.css";

type Metric = "rack" | "wip" | "all";

const SHEETS: { value: Metric; label: string }[] = [
  { value: "rack", label: "Di rak" },
  { value: "wip", label: "WIP" },
  { value: "all", label: "Rak + WIP" },
];

function pick(row: Pick<InventoryRow, "rack" | "wip">, metric: Metric): SizeQty {
  return metric === "all" ? addQty([row.rack, row.wip]) : row[metric];
}

export function SizeStock({ data }: { data: InventoryData }) {
  const { filtered, controls } = useInventoryFilter(data.rows, data.products);
  const [metric, setMetric] = useState<Metric>("rack");

  const total = { rack: addQty(filtered.map((row) => row.rack)), wip: addQty(filtered.map((row) => row.wip)) };
  const sizes = data.sizes.filter((size) => total.rack[size] || total.wip[size]);
  const shown = pick(total, metric);

  const byColor = new Map<string, InventoryRow[]>();
  for (const row of filtered) {
    // Baris yang kosong untuk tab ini hanya menambah angka 0.
    if (sumQty(pick(row, metric)) === 0) continue;
    const key = `${row.fabricCode}:${row.colorName}`;
    byColor.set(key, [...(byColor.get(key) ?? []), row]);
  }

  return (
    <>
      <PageHeader title="Stok per Size" subtitle="Stok rak langsung dari office. Ganti tab di bawah tabel untuk lihat WIP." />
      <MobileSectionNav items={STOCK_SECTIONS} current="size" ariaLabel="Bagian stok" />
      {data.rackIssue ? <Note tone="warning">{data.rackIssue}</Note> : null}
      {controls}
      {filtered.length === 0 ? (
        <Card>
          <EmptyState title="Tidak ada stok yang cocok" description="Ubah pencarian atau pilih produk lain." />
        </Card>
      ) : (
        <div className={styles.book} data-metric={metric}>
          <div className={styles.grid} tabIndex={0} role="region" aria-label="Tabel stok per size">
            <table>
              <thead>
                <tr>
                  <th className={styles.color}>Warna</th>
                  <th className={styles.wide}>Kain</th>
                  <th className={styles.wide}>Produk</th>
                  <th>Series</th>
                  {sizes.map((size) => (
                    <th key={size} className={styles.num}>{size}</th>
                  ))}
                  <th className={styles.num}>Total</th>
                </tr>
              </thead>
              {[...byColor].map(([key, rows]) => (
                <tbody key={key}>
                  {rows.map((row, index) => {
                    const value = pick(row, metric);
                    return (
                      <tr key={row.key}>
                        {index === 0 ? (
                          <>
                            <th scope="rowgroup" rowSpan={rows.length} className={styles.color}>
                              <span className={styles.swatch} style={{ background: row.hex }} />
                              {row.colorName}
                            </th>
                            <td rowSpan={rows.length} className={styles.wide}>{row.fabricCode}</td>
                          </>
                        ) : null}
                        <td className={styles.wide}>{row.product}</td>
                        <td>
                          <span className={styles.full}>{row.seriesGroup === "Tanpa series" ? "-" : row.seriesGroup}</span>
                          <span className={styles.short}>
                            {row.seriesGroup === "Tanpa series" ? row.product : row.seriesGroup.split(" / ")[0]}
                          </span>
                        </td>
                        {sizes.map((size) =>
                          value[size] ? (
                            <td key={size} className={styles.num}>{formatQty(value[size])}</td>
                          ) : (
                            <td key={size} className={`${styles.num} ${styles.zero}`} aria-label="0">·</td>
                          ),
                        )}
                        <td className={`${styles.num} ${styles.sum}`}>{formatQty(sumQty(value))}</td>
                      </tr>
                    );
                  })}
                </tbody>
              ))}
              <tfoot>
                <tr className={styles.total}>
                  <th className={styles.color}>TOTAL</th>
                  <td className={styles.wide} />
                  <td className={styles.wide} />
                  <td>{byColor.size} warna</td>
                  {sizes.map((size) => (
                    <td key={size} className={styles.num}>{formatQty(shown[size])}</td>
                  ))}
                  <td className={styles.num}>{formatQty(sumQty(shown))}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <div className={styles.sheets} role="group" aria-label="Pilih data">
            {SHEETS.map((sheet) => (
              <button
                key={sheet.value}
                type="button"
                aria-pressed={metric === sheet.value}
                onClick={() => setMetric(sheet.value)}
              >
                {sheet.label}
                <span>{formatQty(sumQty(pick(total, sheet.value)))}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
