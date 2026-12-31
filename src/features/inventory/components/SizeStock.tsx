"use client";

import { useState } from "react";
import { MobileSectionNav } from "@/components/shell/MobileSectionNav";
import { STOCK_SECTIONS } from "@/components/shell/stock-sections";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, EmptyState } from "@/components/ui/primitives";
import { formatQty } from "@/lib/format";
import type { InventoryData } from "../queries";
import { addQty, sumQty, type InventoryRow, type SizeQty } from "../summary";
import { useInventoryFilter } from "./InventoryFilter";
import styles from "./sizeStock.module.css";

type Metric = "rack" | "wip" | "all";

const METRICS: { value: Metric; label: string; hint: string }[] = [
  { value: "rack", label: "Di rak", hint: "siap kirim" },
  { value: "wip", label: "WIP", hint: "masih dikerjakan" },
  { value: "all", label: "Rak + WIP", hint: "total nanti" },
];

function pick(row: Pick<InventoryRow, "rack" | "wip">, metric: Metric): SizeQty {
  return metric === "all" ? addQty([row.rack, row.wip]) : row[metric];
}

/** Makin banyak makin pekat, supaya size yang tebal dan yang tipis kelihatan tanpa membaca angka. */
function shade(qty: number): string {
  if (qty === 0) return styles.none!;
  if (qty < 5) return styles.low!;
  return qty < 15 ? styles.mid! : styles.high!;
}

export function SizeStock({ data }: { data: InventoryData }) {
  const { filtered, controls } = useInventoryFilter(data.rows, data.products);
  const [metric, setMetric] = useState<Metric>("rack");

  const total = { rack: addQty(filtered.map((row) => row.rack)), wip: addQty(filtered.map((row) => row.wip)) };
  const sizes = data.sizes.filter((size) => total.rack[size] || total.wip[size]);
  const shown = pick(total, metric);
  const highest = Math.max(1, ...sizes.map((size) => shown[size] ?? 0));
  const active = METRICS.find((item) => item.value === metric)!;

  const byColor = new Map<string, InventoryRow[]>();
  for (const row of filtered) {
    const key = `${row.fabricCode}:${row.colorName}`;
    byColor.set(key, [...(byColor.get(key) ?? []), row]);
  }

  return (
    <>
      <PageHeader title="Stok per Size" subtitle="Pilih angka yang mau dilihat. Makin pekat kotaknya, makin banyak stoknya." />
      <MobileSectionNav items={STOCK_SECTIONS} current="size" ariaLabel="Bagian stok" />
      <div className={styles.metrics} role="group" aria-label="Angka yang ditampilkan">
        {METRICS.map((item) => (
          <button
            key={item.value}
            type="button"
            className={styles.metric}
            aria-pressed={metric === item.value}
            onClick={() => setMetric(item.value)}
          >
            <span className={styles.metricLabel}>{item.label}</span>
            <span className={styles.metricValue}>{formatQty(sumQty(pick(total, item.value)))}</span>
            <span className={styles.metricHint}>{item.hint}</span>
          </button>
        ))}
      </div>
      {controls}
      {filtered.length === 0 ? (
        <Card>
          <EmptyState title="Tidak ada stok yang cocok" description="Ubah pencarian atau pilih produk lain." />
        </Card>
      ) : (
        <>
          <Card className={styles.overview}>
            <h2 className="h2">{active.label}, semua warna</h2>
            <dl className={styles.bars}>
              {sizes.map((size) => (
                <div
                  key={size}
                  className={styles.bar}
                  title={`Size ${size}: rak ${formatQty(total.rack[size])}, WIP ${formatQty(total.wip[size])}`}
                >
                  <dt>{size}</dt>
                  <dd>
                    <i
                      className={styles.fill}
                      style={{ height: shown[size] ? `${Math.max(3, (shown[size] / highest) * 116)}px` : 0 }}
                      aria-hidden="true"
                    />
                    <b>{formatQty(shown[size])}</b>
                  </dd>
                </div>
              ))}
            </dl>
          </Card>
          <div className={styles.cards}>
            {[...byColor].map(([key, rows]) => (
              <Card key={key} className={styles.card}>
                <header className={styles.head}>
                  <span className={styles.dot} style={{ background: rows[0]!.hex }} />
                  <h2 className="h2">{rows[0]!.colorName}</h2>
                  <span className="sub">{rows[0]!.fabricCode}</span>
                  <b className={styles.sum}>{formatQty(sumQty(addQty(rows.map((row) => pick(row, metric)))))} pcs</b>
                </header>
                {rows.map((row) => {
                  const value = pick(row, metric);
                  return (
                    <section key={row.key} className={styles.series}>
                      <h3>
                        {row.product}
                        {row.seriesGroup === "Tanpa series" ? null : <span>{row.seriesGroup}</span>}
                        <b>{formatQty(sumQty(value))}</b>
                      </h3>
                      <dl className={styles.cells} style={{ gridTemplateColumns: `repeat(${sizes.length}, minmax(0, 1fr))` }}>
                        {sizes.map((size) => (
                          <div
                            key={size}
                            className={shade(value[size] ?? 0)}
                            title={`Size ${size}: rak ${formatQty(row.rack[size])}, WIP ${formatQty(row.wip[size])}`}
                          >
                            <dt>{size}</dt>
                            <dd>{formatQty(value[size])}</dd>
                          </div>
                        ))}
                      </dl>
                    </section>
                  );
                })}
              </Card>
            ))}
          </div>
        </>
      )}
    </>
  );
}
