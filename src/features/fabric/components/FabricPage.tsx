"use client";

import { useState } from "react";
import { MobileSectionNav } from "@/components/shell/MobileSectionNav";
import { STOCK_SECTIONS } from "@/components/shell/stock-sections";
import { Button, SearchInput } from "@/components/ui/controls";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, EmptyState, StatCard } from "@/components/ui/primitives";
import styles from "@/features/inventory/components/inventory.module.css";
import { formatQty } from "@/lib/format";
import type { FabricData } from "../queries";
import { YARDS_PER_SHIRT, estimateShirts } from "../rules";
import { FabricDrawer } from "./FabricDrawer";

export function FabricPage({ data, canEdit }: { data: FabricData; canEdit: boolean }) {
  const [query, setQuery] = useState("");
  const [drawer, setDrawer] = useState<"in" | "out" | null>(null);
  const needle = query.trim().toLowerCase();
  const rows = data.stock.filter((item) =>
    `${item.colorName} ${item.fabricCode} ${item.colorCode}`.toLowerCase().includes(needle),
  );
  const total = {
    yards: rows.reduce((sum, item) => sum + item.yards, 0),
    rolls: rows.reduce((sum, item) => sum + item.rolls, 0),
    shirts: rows.reduce((sum, item) => sum + estimateShirts(item.yards), 0),
  };

  return (
    <>
      <PageHeader
        title="Stok Kain"
        subtitle={`Perkiraan baju dihitung ${formatQty(YARDS_PER_SHIRT)} yard per thobe.`}
        actions={
          canEdit ? (
            <>
              <Button icon="arrow-up" onClick={() => setDrawer("out")}>Kain keluar</Button>
              <Button variant="primary" icon="arrow-down" onClick={() => setDrawer("in")}>Kain masuk</Button>
            </>
          ) : null
        }
      />
      <MobileSectionNav items={STOCK_SECTIONS} current="kain" ariaLabel="Bagian stok" />
      <div className="g3">
        <StatCard label="Sisa kain" value={formatQty(total.yards)} sub="yard" />
        <StatCard label="Roll" value={formatQty(total.rolls)} sub="gulungan" />
        <StatCard label="Perkiraan jadi" value={formatQty(total.shirts)} sub="baju" />
      </div>
      <div className={styles.filter}>
        <SearchInput placeholder="Cari warna atau kode kain" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      <Card className={styles.scroll}>
        {rows.length === 0 ? (
          <EmptyState title="Kain tidak ditemukan" description="Coba nama warna atau kode kain lain." />
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Warna</th>
                <th className={styles.qty}>Roll</th>
                <th className={styles.qty}>Sisa (yard)</th>
                <th className={styles.qty}>Perkiraan baju</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.colorId}>
                  <th scope="row">
                    <span className={styles.color}>
                      <span className={styles.dot} style={{ background: item.hex }} />
                      <span>
                        {item.colorName}
                        <small>{item.fabricCode}{item.colorCode === "-" ? "" : `, ${item.colorCode}`}</small>
                      </span>
                    </span>
                  </th>
                  <td className={styles.qty}>{formatQty(item.rolls)}</td>
                  <td className={`${styles.qty} ${styles.total}`}>
                    {item.yards > 0 ? formatQty(item.yards) : <span className="b b-no">Habis</span>}
                  </td>
                  <td className={styles.qty}>{formatQty(estimateShirts(item.yards))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      <Card>
        <h2 className={`h2 ${styles.cardTitle}`}>Kain masuk dan keluar terakhir</h2>
        {data.history.length === 0 ? (
          <p className="sub pad">Belum ada catatan sejak stok awal.</p>
        ) : (
          data.history.map((item) => (
            <div className="li" key={item.id}>
              <div className="grow">
                <b>{item.colorName}</b>
                <div className="sub">
                  {[item.kind === "in" ? "Masuk" : "Keluar", item.date, item.userName, item.note].filter(Boolean).join(", ")}
                </div>
              </div>
              <b className="num">{item.yards > 0 ? "+" : ""}{formatQty(item.yards)} yard</b>
            </div>
          ))
        )}
      </Card>
      {drawer ? <FabricDrawer kind={drawer} stock={data.stock} onClose={() => setDrawer(null)} /> : null}
    </>
  );
}
