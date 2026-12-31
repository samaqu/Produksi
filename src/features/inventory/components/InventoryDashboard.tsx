"use client";

import { Fragment } from "react";
import { MobileSectionNav } from "@/components/shell/MobileSectionNav";
import { STOCK_SECTIONS } from "@/components/shell/stock-sections";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, EmptyState, StatCard } from "@/components/ui/primitives";
import { formatQty } from "@/lib/format";
import type { InventoryData } from "../queries";
import { addQty, sumQty, type SizeQty } from "../summary";
import { useInventoryFilter } from "./InventoryFilter";
import styles from "./inventory.module.css";

function Cells({ value, sizes, tone }: { value: SizeQty; sizes: string[]; tone: string }) {
  return (
    <>
      {sizes.map((size) => (
        <td key={size} className={`${styles.qty} ${tone}`}>
          {value[size] ? formatQty(value[size]) : <span className={styles.zero}>0</span>}
        </td>
      ))}
      <td className={`${styles.qty} ${styles.total} ${tone}`}>{formatQty(sumQty(value))}</td>
    </>
  );
}

export function InventoryDashboard({ data }: { data: InventoryData }) {
  const { filtered, controls } = useInventoryFilter(data.rows, data.products);
  const rack = addQty(filtered.map((row) => row.rack));
  const wip = addQty(filtered.map((row) => row.wip));

  return (
    <>
      <PageHeader title="Dashboard Stok" subtitle="Baju di rak dan yang masih dikerjakan, per warna dan size." />
      <MobileSectionNav items={STOCK_SECTIONS} current="stok" ariaLabel="Bagian stok" />
      <div className="g3">
        <StatCard label="Di rak" value={formatQty(sumQty(rack))} sub="pcs siap kirim" />
        <StatCard label="WIP" value={formatQty(sumQty(wip))} sub="pcs sudah dipotong, belum masuk rak" />
        <StatCard label="Rak + WIP" value={formatQty(sumQty(rack) + sumQty(wip))} sub="pcs total nanti" />
      </div>
      {controls}
      {filtered.length === 0 ? (
        <Card>
          <EmptyState title="Tidak ada stok yang cocok" description="Ubah pencarian atau pilih produk lain." />
        </Card>
      ) : (
        <Card className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th rowSpan={2} className={styles.sticky}>Warna</th>
                <th rowSpan={2}>Produk dan series</th>
                <th colSpan={data.sizes.length + 1} className={styles.rack}>Di rak (pcs)</th>
                <th colSpan={data.sizes.length + 1} className={styles.wip}>WIP (pcs)</th>
                <th rowSpan={2} className={styles.qty}>Rak + WIP</th>
              </tr>
              <tr>
                {[styles.rack, styles.wip].map((tone) => (
                  <Fragment key={tone}>
                    {data.sizes.map((size) => (
                      <th key={size} className={`${styles.qty} ${tone}`}>{size}</th>
                    ))}
                    <th className={`${styles.qty} ${tone}`}>Total</th>
                  </Fragment>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.key}>
                  <th scope="row" className={styles.sticky}>
                    <span className={styles.color}>
                      <span className={styles.dot} style={{ background: row.hex }} />
                      <span>
                        {row.colorName}
                        <small>{row.fabricCode}, kain {formatQty(row.fabricYards)} yard</small>
                      </span>
                    </span>
                  </th>
                  <td>
                    {row.product}
                    <small>{row.seriesGroup}</small>
                  </td>
                  <Cells value={row.rack} sizes={data.sizes} tone={styles.rack!} />
                  <Cells value={row.wip} sizes={data.sizes} tone={styles.wip!} />
                  <td className={`${styles.qty} ${styles.total}`}>{formatQty(sumQty(row.rack) + sumQty(row.wip))}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" className={styles.sticky}>Total</th>
                <td>Ikut saringan</td>
                <Cells value={rack} sizes={data.sizes} tone={styles.rack!} />
                <Cells value={wip} sizes={data.sizes} tone={styles.wip!} />
                <td className={`${styles.qty} ${styles.total}`}>{formatQty(sumQty(rack) + sumQty(wip))}</td>
              </tr>
            </tfoot>
          </table>
        </Card>
      )}
    </>
  );
}
