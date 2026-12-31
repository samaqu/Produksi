"use client";

import { useState } from "react";
import { MobileSectionNav } from "@/components/shell/MobileSectionNav";
import { STOCK_SECTIONS } from "@/components/shell/stock-sections";
import { Button, SearchInput } from "@/components/ui/controls";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/primitives";
import styles from "@/features/inventory/components/sheet.module.css";
import { formatQty } from "@/lib/format";
import type { FabricData } from "../queries";
import { YARDS_PER_SHIRT, estimateShirts } from "../rules";
import { FabricDrawer } from "./FabricDrawer";
import own from "./fabric.module.css";

type Stock = FabricData["stock"];
type Sheet = "ada" | "habis" | "riwayat";

/** Selalu ada angka di belakang koma, supaya yard sejajar dan gampang dibandingkan. */
const yard = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 2 });

const sum = (rows: Stock, pick: (item: Stock[number]) => number) => rows.reduce((total, item) => total + pick(item), 0);

function groupByFabric(rows: Stock) {
  const groups = new Map<string, Stock>();
  for (const row of rows) groups.set(row.fabricCode, [...(groups.get(row.fabricCode) ?? []), row]);
  return [...groups];
}

function Num({ value, text, className = "" }: { value: number; text: string; className?: string }) {
  return (
    <td className={`${styles.num} ${own.right} ${className}`}>
      {value ? text : <span className={styles.zero} aria-label="0">·</span>}
    </td>
  );
}

/** Yard dan perkiraan baju untuk satu warna, satu jenis kain, atau semuanya. */
function YardCells({ rows }: { rows: Stock }) {
  const yards = sum(rows, (item) => item.yards);
  const shirts = sum(rows, (item) => estimateShirts(item.yards));
  return (
    <>
      <Num value={yards} text={yard.format(yards)} className={`${styles.kain} ${styles.strong}`} />
      <Num value={shirts} text={formatQty(shirts)} />
    </>
  );
}

function YardHeads() {
  return (
    <>
      <th className={`${styles.num} ${styles.kain} ${own.right}`}>Yard</th>
      <th className={`${styles.num} ${own.right}`}>≈ Baju</th>
    </>
  );
}

function StockTable({ rows }: { rows: Stock }) {
  const rolls = sum(rows, (item) => item.rolls);
  return (
    <table>
      <thead>
        <tr>
          <th>Kain</th>
          <th>Warna</th>
          <th className={styles.wide}>Kode</th>
          <th className={`${styles.num} ${own.right}`}>Roll</th>
          <YardHeads />
        </tr>
      </thead>
      {groupByFabric(rows).map(([code, items]) => (
        <tbody key={code}>
          {items.map((item, index) => (
            <tr key={item.colorId}>
              {index === 0 ? (
                <th scope="rowgroup" rowSpan={items.length} className={own.fabric}><span>{code}</span></th>
              ) : null}
              <th scope="row" className={own.name}>
                <span className={styles.swatch} style={{ background: item.hex }} />
                {item.colorName}
              </th>
              <td className={styles.wide}>{item.colorCode}</td>
              <Num value={item.rolls} text={formatQty(item.rolls)} />
              <YardCells rows={[item]} />
            </tr>
          ))}
        </tbody>
      ))}
      <tfoot>
        <tr className={styles.total}>
          <th>TOTAL</th>
          <td>{rows.length} warna</td>
          <td className={styles.wide} />
          <Num value={rolls} text={formatQty(rolls)} />
          <YardCells rows={rows} />
        </tr>
      </tfoot>
    </table>
  );
}

/** Subtotal di tabel sendiri, supaya tidak tertukar dengan stok satu warna. */
function FabricSummary({ rows }: { rows: Stock }) {
  return (
    <div className={`${styles.book} ${own.side}`} data-metric="mix">
      <div className={styles.grid} tabIndex={0} role="region" aria-label="Total per jenis kain">
        <table>
          <thead>
            <tr>
              <th>Per jenis kain</th>
              <YardHeads />
            </tr>
          </thead>
          <tbody>
            {groupByFabric(rows).map(([code, items]) => (
              <tr key={code}>
                <th scope="row" className={own.name}>{code}</th>
                <YardCells rows={items} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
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
          <>
            <div className={own.search}>
              <SearchInput placeholder="Cari warna atau kain" value={query} onChange={(event) => setQuery(event.target.value)} />
            </div>
            {canEdit ? (
              <>
                <Button icon="arrow-up" onClick={() => setDrawer("out")}>Kain keluar</Button>
                <Button variant="primary" icon="arrow-down" onClick={() => setDrawer("in")}>Kain masuk</Button>
              </>
            ) : null}
          </>
        }
      />
      <MobileSectionNav items={STOCK_SECTIONS} current="kain" ariaLabel="Bagian stok" />
      <div className={own.layout}>
        <div className={`${styles.book} ${own.main}`} data-metric="mix">
          <div className={`${styles.grid} ${own.grid}`} tabIndex={0} role="region" aria-label="Tabel stok kain">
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
        {sheet === "ada" && available.length > 0 ? <FabricSummary rows={available} /> : null}
      </div>
      {drawer ? <FabricDrawer kind={drawer} stock={data.stock} onClose={() => setDrawer(null)} /> : null}
    </>
  );
}
