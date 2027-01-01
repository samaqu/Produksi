"use client";

import { useState } from "react";
import { Button, SearchInput } from "@/components/ui/controls";
import { PageHeader } from "@/components/ui/PageHeader";
import { Icon, type IconName } from "@/components/ui/icons";
import { EmptyState, StatCard } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/Tabs";
import styles from "@/features/inventory/components/sheet.module.css";
import plan from "@/features/sheets/components/plan.module.css";
import { formatDateId, formatQty } from "@/lib/format";
import type { FabricData } from "../queries";
import { YARDS_PER_SHIRT, estimateShirts } from "../rules";
import { FabricDrawer } from "./FabricDrawer";
import own from "./fabric.module.css";

type Stock = FabricData["stock"];

/** Selalu ada angka di belakang koma, supaya yard sejajar dan gampang dibandingkan. */
const yard = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const sum = (rows: Stock, pick: (item: Stock[number]) => number) => rows.reduce((total, item) => total + pick(item), 0);

function groupByFabric(rows: Stock) {
  const groups = new Map<string, Stock>();
  for (const row of rows) groups.set(row.fabricCode, [...(groups.get(row.fabricCode) ?? []), row]);
  return [...groups];
}

function Num({ value, text, className = "" }: { value: number; text: string; className?: string }) {
  return (
    <td className={`${styles.num} ${own.right} ${value < 0 ? own.minus : ""} ${className}`}>
      {value ? text : <span className={styles.zero} aria-label="0">·</span>}
    </td>
  );
}

function CardLabel({ icon, text }: { icon: IconName; text: string }) {
  return (
    <span className={own.label}>
      <span className={`ico ${own.icon}`}><Icon name={icon} /></span>
      {text}
    </span>
  );
}

function StockTable({ rows, most }: { rows: Stock; most: number }) {
  const total = {
    rolls: sum(rows, (item) => item.rolls),
    yards: sum(rows, (item) => item.yards),
    shirts: sum(rows, (item) => estimateShirts(item.yards)),
    planned: sum(rows, (item) => item.planned),
  };
  return (
    <table>
      <thead>
        <tr>
          <th>Kain</th>
          <th className={styles.color}>Warna</th>
          <th className={`${styles.num} ${own.right}`}>Roll</th>
          <th className={`${styles.kain} ${own.right}`}>Sisa (yard)</th>
          <th className={`${styles.num} ${own.right}`}>≈ Baju</th>
          <th className={`${styles.num} ${own.right}`}>Rencana PO</th>
          <th className={`${styles.num} ${own.right}`}>Setelah rencana</th>
        </tr>
      </thead>
      {groupByFabric(rows).map(([code, items]) => (
        <tbody key={code}>
          {items.map((item, index) => (
            <tr key={item.colorId}>
              {index === 0 ? (
                <th scope="rowgroup" rowSpan={items.length} className={`${plan.size} ${own.fabric}`}><span>{code}</span></th>
              ) : null}
              <th scope="row" className={styles.color}>
                <span className={styles.swatch} style={{ background: item.hex }} />
                {item.colorName}
                {item.colorCode === "-" ? null : <span className={plan.code}>{item.colorCode}</span>}
              </th>
              <Num value={item.rolls} text={formatQty(item.rolls)} />
              <td className={`${styles.kain} ${styles.strong} ${item.yards < 0 ? own.minus : ""}`}>
                <span className={own.yard}>
                  <span className={own.track} aria-hidden="true">
                    <i style={{ width: `${Math.max(0, (item.yards / most) * 100)}%` }} />
                  </span>
                  <span className={own.amount}>{item.yards ? yard.format(item.yards) : <span className={styles.zero}>·</span>}</span>
                </span>
              </td>
              <Num value={estimateShirts(item.yards)} text={formatQty(estimateShirts(item.yards))} />
              <Num value={item.planned} text={yard.format(item.planned)} />
              <Num value={item.yards - item.planned} text={yard.format(item.yards - item.planned)} />
            </tr>
          ))}
        </tbody>
      ))}
      <tfoot>
        <tr className={styles.total}>
          <th />
          <th className={styles.color}>TOTAL</th>
          <Num value={total.rolls} text={formatQty(total.rolls)} />
          <Num value={total.yards} text={yard.format(total.yards)} />
          <Num value={total.shirts} text={formatQty(total.shirts)} />
          <Num value={total.planned} text={yard.format(total.planned)} />
          <Num value={total.yards - total.planned} text={yard.format(total.yards - total.planned)} />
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
            <td>{formatDateId(item.date)}</td>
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
  /** "semua", "habis", "riwayat", atau kode kain. */
  const [tab, setTab] = useState("semua");
  const [drawer, setDrawer] = useState<"in" | "out" | null>(null);
  const needle = query.trim().toLowerCase();
  const matches = (text: string) => text.toLowerCase().includes(needle);
  const stock = data.stock.filter((item) => matches(`${item.colorName} ${item.fabricCode} ${item.colorCode}`));
  // Selisih minus tetap di lembar utama, supaya salah catat kelihatan.
  const available = stock.filter((item) => item.yards !== 0);
  const empty = stock.filter((item) => item.yards === 0);
  const history = data.history.filter((item) => matches(item.colorName));
  const fabrics = groupByFabric(data.stock.filter((item) => item.yards !== 0));
  const rows = tab === "habis" ? empty : tab === "semua" ? available : available.filter((item) => item.fabricCode === tab);

  const yards = sum(data.stock, (item) => item.yards);
  const planned = sum(data.stock, (item) => item.planned);
  const most = Math.max(1, ...data.stock.map((item) => item.yards));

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
      <div className="g4">
        <StatCard label={<CardLabel icon="scale" text="Sisa kain" />} value={yard.format(yards)} sub={`yard, dari ${formatQty(data.stock.filter((item) => item.yards > 0).length)} warna`} />
        <StatCard label={<CardLabel icon="tag" text="Perkiraan jadi" />} value={formatQty(sum(data.stock, (item) => estimateShirts(item.yards)))} sub="baju" />
        <StatCard label={<CardLabel icon="package" text="Roll" />} value={formatQty(sum(data.stock, (item) => item.rolls))} sub="roll tercatat" />
        <StatCard
          label={<CardLabel icon="calendar" text="Akan dipakai jadwal" />}
          value={yard.format(planned)}
          sub={
            <>
              yard, sisa {yard.format(yards - planned)} setelahnya
              <span className={`bar ${own.plannedBar}`} aria-hidden="true">
                <i className={own.used} style={{ width: `${yards > 0 ? Math.min(100, (planned / yards) * 100) : 0}%` }} />
              </span>
            </>
          }
        />
      </div>
      <Tabs
        ariaLabel="Jenis kain"
        value={tab}
        onChange={setTab}
        items={[
          { value: "semua", label: "Semua", count: available.length },
          ...fabrics.map(([code, items]) => ({ value: code, label: code, count: items.length })),
          { value: "habis", label: "Habis", count: empty.length },
          { value: "riwayat", label: "Riwayat" },
        ]}
      />
      <div className={`${styles.book} ${plan.book}`}>
        <div className={`${styles.grid} ${plan.grid} ${own.grid}`} tabIndex={0} role="region" aria-label="Tabel stok kain">
          {tab === "riwayat" ? (
            history.length > 0 ? (
              <HistoryTable rows={history} />
            ) : (
              <EmptyState title="Belum ada catatan" description="Kain masuk, keluar, dan yang dipotong untuk PO muncul di sini." />
            )
          ) : rows.length > 0 ? (
            <StockTable rows={rows} most={most} />
          ) : (
            <EmptyState title="Tidak ada yang cocok" description="Coba kata lain, atau pilih lembar Semua." />
          )}
        </div>
      </div>
      {drawer ? <FabricDrawer kind={drawer} stock={data.stock} onClose={() => setDrawer(null)} /> : null}
    </>
  );
}
