"use client";

import { useState } from "react";
import { MobileSectionNav } from "@/components/shell/MobileSectionNav";
import { STOCK_SECTIONS } from "@/components/shell/stock-sections";
import { Button, SearchInput } from "@/components/ui/controls";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/primitives";
import filterStyles from "@/features/inventory/components/inventory.module.css";
import styles from "@/features/inventory/components/sheet.module.css";
import { formatQty } from "@/lib/format";
import type { FabricData } from "../queries";
import { YARDS_PER_SHIRT, estimateShirts } from "../rules";
import { FabricDrawer } from "./FabricDrawer";

type Stock = FabricData["stock"];
type Sheet = "ada" | "habis" | "riwayat";

/** Roll, yard, dan perkiraan baju untuk satu warna, satu jenis kain, atau semuanya. */
function Totals({ rows }: { rows: Stock }) {
  const cells = [
    { key: "roll", value: rows.reduce((sum, item) => sum + item.rolls, 0), tone: "" },
    { key: "yard", value: rows.reduce((sum, item) => sum + item.yards, 0), tone: `${styles.kain} ${styles.strong}` },
    { key: "baju", value: rows.reduce((sum, item) => sum + estimateShirts(item.yards), 0), tone: "" },
  ];
  return cells.map(({ key, value, tone }) => (
    <td key={key} className={`${styles.num} ${tone}`}>
      {value ? formatQty(value) : <span className={styles.zero} aria-label="0">·</span>}
    </td>
  ));
}

function StockTable({ rows }: { rows: Stock }) {
  const byFabric = new Map<string, Stock>();
  for (const row of rows) byFabric.set(row.fabricCode, [...(byFabric.get(row.fabricCode) ?? []), row]);

  return (
    <table>
      <thead>
        <tr>
          <th className={styles.color}>Warna</th>
          <th className={styles.wide}>Kode</th>
          <th className={styles.num}>Roll</th>
          <th className={`${styles.num} ${styles.kain}`}>
            <span className={styles.full}>Sisa kain (yard)</span>
            <span className={styles.short}>Yard</span>
          </th>
          <th className={styles.num}>≈ Baju</th>
        </tr>
      </thead>
      {[...byFabric].map(([code, items]) => (
        <tbody key={code}>
          <tr className={styles.section}>
            <th scope="rowgroup" className={styles.color}>{code}</th>
            <td className={styles.wide}>{items.length} warna</td>
            <Totals rows={items} />
          </tr>
          {items.map((item) => (
            <tr key={item.colorId}>
              <th scope="row" className={styles.color}>
                <span className={styles.swatch} style={{ background: item.hex }} />
                {item.colorName}
              </th>
              <td className={styles.wide}>{item.colorCode}</td>
              <Totals rows={[item]} />
            </tr>
          ))}
        </tbody>
      ))}
      <tfoot>
        <tr className={styles.total}>
          <th className={styles.color}>TOTAL</th>
          <td className={styles.wide}>{rows.length} warna</td>
          <Totals rows={rows} />
        </tr>
      </tfoot>
    </table>
  );
}

function HistoryTable({ rows }: { rows: FabricData["history"] }) {
  return (
    <table>
      <thead>
        <tr>
          <th className={styles.color}>Warna</th>
          <th>Tanggal</th>
          <th className={styles.num}>Yard</th>
          <th className={styles.num}>Roll</th>
          <th>Dicatat oleh</th>
          <th>Catatan</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((item) => (
          <tr key={item.id}>
            <th scope="row" className={styles.color}>{item.colorName}</th>
            <td>{item.date}</td>
            <td className={`${styles.num} ${styles.strong}`}>{item.yards > 0 ? "+" : ""}{formatQty(item.yards)}</td>
            <td className={styles.num}>{item.rolls > 0 ? "+" : ""}{formatQty(item.rolls)}</td>
            <td>{item.userName ?? "-"}</td>
            <td>{item.note || "-"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function FabricPage({ data, canEdit }: { data: FabricData; canEdit: boolean }) {
  const [query, setQuery] = useState("");
  const [sheet, setSheet] = useState<Sheet>("ada");
  const [drawer, setDrawer] = useState<"in" | "out" | null>(null);
  const needle = query.trim().toLowerCase();
  const matches = (text: string) => text.toLowerCase().includes(needle);
  const stock = data.stock.filter((item) => matches(`${item.colorName} ${item.fabricCode} ${item.colorCode}`));
  // Selisih minus tetap di lembar utama, supaya salah catat kelihatan.
  const available = stock.filter((item) => item.yards !== 0);
  const empty = stock.filter((item) => item.yards === 0);
  const history = data.history.filter((item) => matches(item.colorName));

  const sheets: { value: Sheet; label: string; count: number }[] = [
    { value: "ada", label: "Ada kain", count: available.length },
    { value: "habis", label: "Habis", count: empty.length },
    { value: "riwayat", label: "Riwayat", count: history.length },
  ];
  const count = sheets.find((item) => item.value === sheet)!.count;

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
      <div className={filterStyles.filter}>
        <SearchInput placeholder="Cari warna atau kode kain" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      <div className={styles.book} data-metric="mix">
        <div className={styles.grid} tabIndex={0} role="region" aria-label="Tabel stok kain">
          {count === 0 ? (
            needle ? (
              <EmptyState title="Tidak ada yang cocok" description="Coba nama warna atau kode kain lain." />
            ) : sheet === "riwayat" ? (
              <EmptyState title="Belum ada catatan" description="Kain masuk dan keluar sejak stok awal muncul di sini." />
            ) : (
              <EmptyState title="Kosong" description="Tidak ada warna di lembar ini." />
            )
          ) : sheet === "riwayat" ? (
            <HistoryTable rows={history} />
          ) : (
            <StockTable rows={sheet === "ada" ? available : empty} />
          )}
        </div>
        <div className={styles.sheets} role="group" aria-label="Pilih lembar">
          {sheets.map((item) => (
            <button key={item.value} type="button" aria-pressed={sheet === item.value} onClick={() => setSheet(item.value)}>
              {item.label} <span>{item.count}</span>
            </button>
          ))}
        </div>
      </div>
      {drawer ? <FabricDrawer kind={drawer} stock={data.stock} onClose={() => setDrawer(null)} /> : null}
    </>
  );
}
