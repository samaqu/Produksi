"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, Field, Input } from "@/components/ui/controls";
import { PageHeader } from "@/components/ui/PageHeader";
import { Note } from "@/components/ui/primitives";
import { YARDS_PER_SHIRT, yardsFor } from "@/features/fabric/rules";
import styles from "@/features/inventory/components/sheet.module.css";
import { formatQty } from "@/lib/format";
import { cellKey } from "../draft";
import { saveDraft } from "../draft-actions";
import type { DraftData } from "../draft-queries";
import own from "./draft.module.css";

const whole = (value: number) => formatQty(Math.round(value));

function Num({ value, className = "" }: { value: number; className?: string }) {
  return (
    <td className={`${styles.num} ${className}`}>
      {value ? whole(value) : <span className={styles.zero} aria-label="0">·</span>}
    </td>
  );
}

export function DraftPage({ data, canEdit }: { data: DraftData; canEdit: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [poNumber, setPoNumber] = useState(data.plan?.poNumber ?? data.suggestedPo);
  const [planDate, setPlanDate] = useState(() => data.plan?.planDate ?? new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }));
  const [cells, setCells] = useState<Record<string, number>>(() => Object.fromEntries(data.lines.map((line) => [cellKey(line), line.qty])));

  const qtyOf = (colorId: string, seriesId: string, size: string) => cells[cellKey({ colorId, seriesId, size })] ?? 0;
  const rowTotal = (colorId: string, seriesId: string) => data.sizes.reduce((sum, size) => sum + qtyOf(colorId, seriesId, size), 0);
  const colorTotal = (colorId: string) => data.series.reduce((sum, item) => sum + rowTotal(colorId, item.id), 0);
  const sizeTotal = (size: string) => data.colors.reduce((sum, color) => sum + data.series.reduce((part, item) => part + qtyOf(color.id, item.id, size), 0), 0);
  const total = data.colors.reduce((sum, color) => sum + colorTotal(color.id), 0);

  const setCell = (key: string, text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, 4);
    setDirty(true);
    setCells((current) => ({ ...current, [key]: Number(digits) }));
  };

  const save = () => {
    setError(null);
    startTransition(async () => {
      const result = await saveDraft({
        planId: data.plan?.id ?? null,
        poNumber,
        planDate,
        cells: Object.entries(cells)
          .filter(([, qty]) => qty > 0)
          .map(([key, qty]) => {
            const [colorId, seriesId, size] = key.split("|");
            return { colorId, seriesId, size, qty };
          }),
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDirty(false);
      router.replace(`/input-jadwal?po=${result.planId}`);
      router.refresh();
    });
  };

  return (
    <>
      <PageHeader
        title="Input Jadwal"
        subtitle={`Isi jumlah pcs per size. Kain dihitung ${formatQty(YARDS_PER_SHIRT)} yard per thobe. Hasilnya urut per size di Jadwal Cetak.`}
        actions={
          canEdit ? (
            <Button variant="primary" icon="check" onClick={save} disabled={pending || !dirty}>
              {pending ? "Menyimpan…" : dirty || !data.plan ? "Simpan" : "Tersimpan"}
            </Button>
          ) : null
        }
      />
      {data.warning ? <Note tone="warning">{data.warning}</Note> : null}
      {error ? <Note tone="danger">{error}</Note> : null}
      <div className={own.top}>
        <Field label="No. PO" htmlFor="draft-po">
          <Input id="draft-po" value={poNumber} maxLength={30} disabled={!canEdit} onChange={(event) => { setPoNumber(event.target.value); setDirty(true); }} />
        </Field>
        <Field label="Tanggal" htmlFor="draft-date">
          <Input id="draft-date" type="date" value={planDate} disabled={!canEdit} onChange={(event) => { setPlanDate(event.target.value); setDirty(true); }} />
        </Field>
        <nav className={`scroller ${own.drafts}`} aria-label="Pilih jadwal">
          {dirty ? (
            <span className="sub">Simpan dulu sebelum pindah jadwal.</span>
          ) : (
            <>
              {data.drafts.map((item) => (
                <Link key={item.id} prefetch={false} href={`/input-jadwal?po=${item.id}`} className={`chip ${item.id === data.plan?.id ? "on" : ""}`}>
                  {item.poNumber}
                </Link>
              ))}
              {canEdit ? <Link prefetch={false} href="/input-jadwal?po=baru" className={`chip ${data.plan ? "" : "on"}`}>PO baru</Link> : null}
            </>
          )}
        </nav>
      </div>
      <div className={`${styles.book} ${own.book}`} data-metric="mix">
        <div className={`${styles.grid} ${own.grid}`} tabIndex={0} role="region" aria-label="Tabel input jadwal">
          <table>
            <thead>
              <tr>
                <th className={styles.color}>Warna</th>
                <th>Series</th>
                {data.sizes.map((size) => <th key={size} className={`${styles.num} ${own.size}`}>{size}</th>)}
                <th className={`${styles.num} ${styles.gabung}`}>Total</th>
                <th className={`${styles.num} ${styles.rak}`}>Rak + WIP</th>
                <th className={`${styles.num} ${styles.kain}`}>Butuh</th>
                <th className={`${styles.num} ${styles.kain}`}>Sisa</th>
                <th className={`${styles.num} ${styles.kain}`}>Setelahnya</th>
                <th>Cek kain</th>
              </tr>
            </thead>
            {data.colors.map((color) => {
              const need = yardsFor("Thobe", colorTotal(color.id));
              const enough = need <= color.yards;
              const span = data.series.length;
              return (
                <tbody key={color.id}>
                  {data.series.map((item, index) => (
                    <tr key={item.id}>
                      {index === 0 ? (
                        <>
                          <th scope="rowgroup" rowSpan={span} className={styles.color}>
                            <span className={styles.swatch} style={{ background: color.hex }} />
                            {color.name}
                            <span className={own.code}>{color.fabricCode}</span>
                          </th>
                        </>
                      ) : null}
                      <td>{item.name}</td>
                      {data.sizes.map((size) => {
                        const key = cellKey({ colorId: color.id, seriesId: item.id, size });
                        return (
                          <td key={size} className={`${own.size} ${own.cell}`}>
                            <input
                              inputMode="numeric"
                              aria-label={`${color.name} ${color.fabricCode} ${item.name} size ${size}`}
                              value={cells[key] || ""}
                              readOnly={!canEdit}
                              onChange={(event) => setCell(key, event.target.value)}
                              onFocus={(event) => event.target.select()}
                            />
                          </td>
                        );
                      })}
                      <Num value={rowTotal(color.id, item.id)} className={`${styles.gabung} ${styles.strong}`} />
                      <Num value={color.stock[item.id] ?? 0} className={styles.rak} />
                      {index === 0 ? (
                        <>
                          <td rowSpan={span} className={`${styles.num} ${styles.kain}`}>{need ? whole(need) : <span className={styles.zero}>·</span>}</td>
                          <td rowSpan={span} className={`${styles.num} ${styles.kain}`}>{whole(color.yards)}</td>
                          <td rowSpan={span} className={`${styles.num} ${styles.kain}`}>{need ? whole(color.yards - need) : <span className={styles.zero}>·</span>}</td>
                          <td rowSpan={span}>
                            {need ? <span className={`b ${enough ? "b-ok" : "b-no"}`}>{enough ? "Cukup" : "Kurang"}</span> : null}
                          </td>
                        </>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              );
            })}
            <tfoot>
              <tr className={styles.total}>
                <th className={styles.color}>TOTAL</th>
                <td />
                {data.sizes.map((size) => <Num key={size} value={sizeTotal(size)} className={own.size} />)}
                <Num value={total} />
                <td />
                <Num value={yardsFor("Thobe", total)} />
                <td />
                <td />
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </>
  );
}
