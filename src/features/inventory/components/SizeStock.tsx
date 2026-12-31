"use client";

import { MobileSectionNav } from "@/components/shell/MobileSectionNav";
import { STOCK_SECTIONS } from "@/components/shell/stock-sections";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, EmptyState } from "@/components/ui/primitives";
import { formatQty } from "@/lib/format";
import type { InventoryData } from "../queries";
import { addQty, sumQty, type InventoryRow } from "../summary";
import { useInventoryFilter } from "./InventoryFilter";
import styles from "./inventory.module.css";

function SizeTable({ rows, sizes, showSeries }: { rows: InventoryRow[]; sizes: string[]; showSeries: boolean }) {
  const blocks = [
    ...(showSeries ? rows.map((row) => ({ label: `${row.product}, ${row.seriesGroup}`, rows: [row] })) : []),
    ...(!showSeries || rows.length > 1 ? [{ label: "Semua", rows }] : []),
  ];

  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Posisi</th>
            {sizes.map((size) => (
              <th key={size} className={styles.qty}>{size}</th>
            ))}
            <th className={styles.qty}>Total</th>
          </tr>
        </thead>
        {blocks.map((block) => {
          const rack = addQty(block.rows.map((row) => row.rack));
          const wip = addQty(block.rows.map((row) => row.wip));
          return (
            <tbody key={block.label}>
              {blocks.length > 1 || showSeries ? (
                <tr>
                  <th colSpan={sizes.length + 2} className={styles.block}>{block.label}</th>
                </tr>
              ) : null}
              {[
                { label: "Rak", value: rack, tone: styles.rack },
                { label: "WIP", value: wip, tone: styles.wip },
                { label: "Total", value: addQty([rack, wip]), tone: styles.total },
              ].map((line) => (
                <tr key={line.label}>
                  <th scope="row" className={line.tone}>{line.label}</th>
                  {sizes.map((size) => (
                    <td key={size} className={`${styles.qty} ${line.tone}`}>
                      {line.value[size] ? formatQty(line.value[size]) : <span className={styles.zero}>0</span>}
                    </td>
                  ))}
                  <td className={`${styles.qty} ${styles.total} ${line.tone}`}>{formatQty(sumQty(line.value))}</td>
                </tr>
              ))}
            </tbody>
          );
        })}
      </table>
    </div>
  );
}

export function SizeStock({ data }: { data: InventoryData }) {
  const { filtered, controls } = useInventoryFilter(data.rows, data.products);
  const byColor = new Map<string, InventoryRow[]>();
  for (const row of filtered) {
    const key = `${row.fabricCode}:${row.colorName}`;
    byColor.set(key, [...(byColor.get(key) ?? []), row]);
  }

  return (
    <>
      <PageHeader title="Stok per Size" subtitle="Series turunan dihitung bersama induknya, karena stoknya berbagi." />
      <MobileSectionNav items={STOCK_SECTIONS} current="size" ariaLabel="Bagian stok" />
      {controls}
      {filtered.length === 0 ? (
        <Card>
          <EmptyState title="Tidak ada stok yang cocok" description="Ubah pencarian atau pilih produk lain." />
        </Card>
      ) : (
        <>
          <Card>
            <h2 className={`h2 ${styles.cardTitle}`}>Semua warna</h2>
            <SizeTable rows={filtered} sizes={data.sizes} showSeries={false} />
          </Card>
          <div className={styles.cards}>
            {[...byColor].map(([key, rows]) => (
              <Card key={key}>
                <h2 className={`h2 ${styles.cardTitle}`}>
                  <span className={styles.dot} style={{ background: rows[0]!.hex }} />
                  {rows[0]!.colorName}
                  <span className="b b-nt">{rows[0]!.fabricCode}</span>
                </h2>
                <SizeTable rows={rows} sizes={data.sizes} showSeries />
              </Card>
            ))}
          </div>
        </>
      )}
    </>
  );
}
