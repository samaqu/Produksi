"use client";

import { useState } from "react";
import { SearchInput } from "@/components/ui/controls";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState, Note } from "@/components/ui/primitives";
import styles from "@/features/inventory/components/sheet.module.css";
import { formatQty } from "@/lib/format";
import type { Sheet, SheetColumn } from "../build";
import own from "./sheets.module.css";

function cellClass(column: SheetColumn, first: boolean) {
  return [
    first ? styles.color : "",
    column.num ? styles.num : "",
    column.tone ? `${styles[column.tone]} ${styles.strong}` : "",
    column.wide ? styles.wide : "",
  ].join(" ");
}

function Value({ value, column }: { value: string | number; column: SheetColumn }) {
  if (!column.num || typeof value === "string") return value;
  return value === 0 ? <span className={styles.zero} aria-label="0">·</span> : formatQty(Math.round(value * 10) / 10);
}

/** Satu halaman = satu tab di sheet. Kalau isinya beberapa tabel, tiap tabel jadi lembar di bawah. */
export function SheetView({
  title,
  subtitle,
  warning,
  sheets,
}: {
  title: string;
  subtitle: string;
  warning?: string | null;
  sheets: Sheet[];
}) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const sheet = sheets[active];
  const needle = query.trim().toLowerCase();
  const rows = sheet?.rows.filter((row) => row.cells.some((cell) => typeof cell === "string" && cell.toLowerCase().includes(needle))) ?? [];

  return (
    <>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <div className={own.search}>
            <SearchInput placeholder={`Cari di ${title}`} value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
        }
      />
      {warning ? <Note tone="warning">{warning}</Note> : null}
      <div className={`${styles.book} ${own.fit}`} data-metric="mix">
        <div className={`${styles.grid} ${own.grid}`} tabIndex={0} role="region" aria-label={`Tabel ${title}`}>
          {!sheet || rows.length === 0 ? (
            <EmptyState title={needle ? "Tidak ada yang cocok" : "Belum ada data"} />
          ) : (
            <table>
              <thead>
                <tr>
                  {sheet.columns.map((column, index) => (
                    <th key={column.label} className={cellClass(column, index === 0)}>{column.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.key}>
                    {sheet.columns.map((column, index) =>
                      index === 0 ? (
                        <th key={column.label} scope="row" className={cellClass(column, true)}>
                          {row.hex ? <span className={styles.swatch} style={{ background: row.hex }} /> : null}
                          {row.cells[0]}
                        </th>
                      ) : (
                        <td key={column.label} className={cellClass(column, false)}>
                          <Value value={row.cells[index]!} column={column} />
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
              {sheet.columns.some((column) => column.sum) ? (
                <tfoot>
                  <tr className={styles.total}>
                    {sheet.columns.map((column, index) =>
                      index === 0 ? (
                        <th key={column.label} className={styles.color}>TOTAL</th>
                      ) : (
                        <td key={column.label} className={`${column.num ? styles.num : ""} ${column.wide ? styles.wide : ""}`}>
                          {column.sum ? (
                            <Value value={rows.reduce((sum, row) => sum + Number(row.cells[index]), 0)} column={column} />
                          ) : null}
                        </td>
                      ),
                    )}
                  </tr>
                </tfoot>
              ) : null}
            </table>
          )}
        </div>
        {sheets.length > 1 ? (
          <div className={`${styles.sheets} ${own.sheets}`} role="group" aria-label="Pilih lembar">
            {sheets.map((item, index) => (
              <button key={item.label} type="button" aria-pressed={index === active} onClick={() => setActive(index)}>
                {item.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </>
  );
}
