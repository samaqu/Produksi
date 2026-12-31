"use client";

import { Fragment, useState } from "react";
import { MobileSectionNav } from "@/components/shell/MobileSectionNav";
import { STOCK_SECTIONS } from "@/components/shell/stock-sections";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, EmptyState, Note } from "@/components/ui/primitives";
import { estimateShirts } from "@/features/fabric/rules";
import { formatQty } from "@/lib/format";
import type { InventoryData } from "../queries";
import { addQty, sumQty, type InventoryRow, type SizeQty } from "../summary";
import { useInventoryFilter } from "./InventoryFilter";
import styles from "./sheet.module.css";

function Num({ value, className = "" }: { value: number | undefined; className?: string }) {
  return value ? (
    <td className={`${styles.num} ${className}`}>{formatQty(value)}</td>
  ) : (
    <td className={`${styles.num} ${styles.zero} ${className}`} aria-label="0">·</td>
  );
}

/** Satu kelompok kolom: per size kalau tab lengkap, lalu totalnya. */
function Group({ value, sizes, tone }: { value: SizeQty; sizes: string[]; tone: string }) {
  return (
    <>
      {sizes.map((size) => (
        <Num key={size} value={value[size]} />
      ))}
      <Num value={sumQty(value)} className={`${tone} ${styles.strong}`} />
    </>
  );
}

export function InventoryDashboard({ data }: { data: InventoryData }) {
  const { filtered, controls } = useInventoryFilter(data.rows, data.products);
  const [detail, setDetail] = useState(false);

  const byColor = new Map<string, InventoryRow[]>();
  for (const row of filtered) {
    const key = `${row.fabricCode}:${row.colorName}`;
    byColor.set(key, [...(byColor.get(key) ?? []), row]);
  }

  const rack = addQty(filtered.map((row) => row.rack));
  const wip = addQty(filtered.map((row) => row.wip));
  // Kain dihitung sekali per warna, bukan per baris.
  const fabric = [...byColor.values()].map((rows) => rows[0]!.fabricYards);
  const yards = fabric.reduce((sum, value) => sum + value, 0);
  const shirts = fabric.reduce((sum, value) => sum + estimateShirts(value), 0);
  const sizes = detail ? data.sizes.filter((size) => rack[size] || wip[size]) : [];

  const groups = [
    { label: "Di rak", tone: styles.rak! },
    { label: "WIP", tone: styles.wip! },
    { label: "Rak + WIP", tone: styles.gabung! },
  ];
  const span = detail ? 2 : 1;

  return (
    <>
      <PageHeader title="Dashboard Stok" subtitle="Stok rak langsung dari office. Kain dan WIP dari catatan produksi." />
      <MobileSectionNav items={STOCK_SECTIONS} current="stok" ariaLabel="Bagian stok" />
      {data.rackIssue ? <Note tone="warning">{data.rackIssue}</Note> : null}
      {controls}
      {filtered.length === 0 ? (
        <Card>
          <EmptyState title="Tidak ada stok yang cocok" description="Ubah pencarian atau pilih produk lain." />
        </Card>
      ) : (
        <div className={styles.book} data-metric="mix">
          <div className={styles.grid} tabIndex={0} role="region" aria-label="Tabel dashboard stok">
            <table>
              <thead>
                <tr>
                  <th rowSpan={span} className={styles.color}>Warna</th>
                  <th rowSpan={span} className={styles.wide}>Kain</th>
                  <th rowSpan={span} className={styles.wide}>Produk</th>
                  <th rowSpan={span}>Series</th>
                  <th rowSpan={span} className={`${styles.num} ${styles.kain}`}>
                    <span className={styles.full}>Sisa kain (yard)</span>
                    <span className={styles.short}>Kain</span>
                  </th>
                  <th rowSpan={span} className={`${styles.num} ${styles.kain} ${styles.wide}`}>≈ Baju</th>
                  {groups.map((group) => (
                    <th key={group.label} colSpan={sizes.length + 1} className={`${styles.num} ${group.tone}`}>
                      {group.label === "Rak + WIP" ? (
                        <>
                          <span className={styles.full}>{group.label}</span>
                          <span className={styles.short}>Total</span>
                        </>
                      ) : (
                        group.label
                      )}
                    </th>
                  ))}
                </tr>
                {detail ? (
                  <tr className={styles.second}>
                    {groups.map((group) => (
                      <Fragment key={group.label}>
                        {sizes.map((size) => (
                          <th key={size} className={`${styles.num} ${group.tone}`}>{size}</th>
                        ))}
                        <th className={`${styles.num} ${group.tone}`}>Total</th>
                      </Fragment>
                    ))}
                  </tr>
                ) : null}
              </thead>
              {[...byColor].map(([key, rows]) => (
                <tbody key={key}>
                  {rows.map((row, index) => (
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
                      {index === 0 ? (
                        <>
                          <td rowSpan={rows.length} className={`${styles.num} ${styles.kain}`}>
                            {row.fabricYards ? formatQty(row.fabricYards) : <span className={styles.zero}>·</span>}
                          </td>
                          <td rowSpan={rows.length} className={`${styles.num} ${styles.kain} ${styles.wide}`}>
                            {estimateShirts(row.fabricYards) || <span className={styles.zero}>·</span>}
                          </td>
                        </>
                      ) : null}
                      <Group value={row.rack} sizes={sizes} tone={styles.rak!} />
                      <Group value={row.wip} sizes={sizes} tone={styles.wip!} />
                      <Group value={addQty([row.rack, row.wip])} sizes={sizes} tone={styles.gabung!} />
                    </tr>
                  ))}
                </tbody>
              ))}
              <tfoot>
                <tr className={styles.total}>
                  <th className={styles.color}>TOTAL</th>
                  <td className={styles.wide} />
                  <td className={styles.wide} />
                  <td>{byColor.size} warna</td>
                  <Num value={yards} />
                  <Num value={shirts} className={styles.wide} />
                  <Group value={rack} sizes={sizes} tone="" />
                  <Group value={wip} sizes={sizes} tone="" />
                  <Group value={addQty([rack, wip])} sizes={sizes} tone="" />
                </tr>
              </tfoot>
            </table>
          </div>
          <div className={styles.sheets} role="group" aria-label="Pilih tampilan">
            {[
              { label: "Ringkas", value: false },
              { label: "Per size", value: true },
            ].map((sheet) => (
              <button
                key={sheet.label}
                type="button"
                aria-pressed={detail === sheet.value}
                onClick={() => setDetail(sheet.value)}
              >
                {sheet.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
