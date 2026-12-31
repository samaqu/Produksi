"use client";

import { useState } from "react";
import { Note } from "@/components/ui/primitives";
import { yardsFor } from "@/features/fabric/rules";
import styles from "@/features/inventory/components/sheet.module.css";
import own from "@/features/sheets/components/plan.module.css";
import { SizeTabs } from "@/features/sheets/components/SizeTabs";
import { formatDateId, formatQty } from "@/lib/format";
import { saveLineCheckbox, saveTailor } from "../actions";
import type { PlanDetail, PlanLineView } from "../queries";

const whole = (value: number) => formatQty(Math.round(value));
const pcs = (lines: PlanLineView[]) => lines.reduce((sum, line) => sum + line.qty, 0);

function groupBy(lines: PlanLineView[], keyOf: (line: PlanLineView) => string) {
  const groups = new Map<string, PlanLineView[]>();
  for (const line of lines) groups.set(keyOf(line), [...(groups.get(keyOf(line)) ?? []), line]);
  return [...groups];
}

export function fabricNeeds(lines: PlanLineView[]) {
  return groupBy(lines, (line) => line.colorId).map(([colorId, items]) => ({
    colorId,
    name: items[0]!.colorName,
    code: items[0]!.fabricCode,
    hex: items[0]!.colorHex,
    qty: pcs(items),
    need: items.reduce((sum, line) => sum + yardsFor(line.productName, line.qty), 0),
  }));
}

function FabricTable({ plan, yards }: { plan: PlanDetail; yards: Record<string, number> }) {
  const rows = fabricNeeds(plan.lines);
  // Kain yang sudah dipotong sudah keluar dari stok, jadi sisa dan cek hanya berlaku sebelum dipotong.
  const planning = plan.plan.status === "draft" || plan.plan.status === "reserved";
  return (
    <table>
      <thead>
        <tr>
          <th className={styles.color}>Warna</th>
          <th className={styles.num}>Jumlah</th>
          <th className={`${styles.num} ${styles.kain}`}>{planning ? "Butuh (yard)" : "Dipakai (yard)"}</th>
          {planning ? (
            <>
              <th className={styles.num}>Sisa kain</th>
              <th className={styles.num}>Setelah potong</th>
              <th>Cek kain</th>
            </>
          ) : null}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const left = yards[row.colorId] ?? 0;
          return (
            <tr key={row.colorId}>
              <th scope="row" className={styles.color}>
                <span className={styles.swatch} style={{ background: row.hex }} />
                {row.name}
                <span className={own.code}>{row.code}</span>
              </th>
              <td className={styles.num}>{formatQty(row.qty)}</td>
              <td className={`${styles.num} ${styles.kain} ${styles.strong}`}>{whole(row.need)}</td>
              {planning ? (
                <>
                  <td className={styles.num}>{whole(left)}</td>
                  <td className={styles.num}>{whole(left - row.need)}</td>
                  <td><span className={`b ${row.need <= left ? "b-ok" : "b-no"}`}>{row.need <= left ? "Cukup" : "Kurang"}</span></td>
                </>
              ) : null}
            </tr>
          );
        })}
      </tbody>
      <tfoot>
        <tr className={styles.total}>
          <th className={styles.color}>TOTAL</th>
          <td className={styles.num}>{formatQty(pcs(plan.lines))}</td>
          <td className={styles.num}>{whole(rows.reduce((sum, row) => sum + row.need, 0))}</td>
          {planning ? <><td /><td /><td /></> : null}
        </tr>
      </tfoot>
    </table>
  );
}

/** Isi satu PO, urut per size, dengan centang potong, bayar jahit, dan penjahit. */
export function CutSheet({ plan, yards, canEdit }: { plan: PlanDetail; yards: Record<string, number>; canEdit: boolean }) {
  const [tab, setTab] = useState("semua");
  const [error, setError] = useState<string | null>(null);
  // Isian langsung tampil, lalu dikembalikan kalau gagal disimpan.
  const [edits, setEdits] = useState<Record<string, Partial<PlanLineView>>>({});
  const lines = plan.lines.map((line) => ({ ...line, ...edits[line.id] }));
  const running = plan.plan.status === "running";
  const received = new Set(plan.results.filter((result) => result.passQty + result.defectQty > 0).map((result) => result.planLineId));

  const bySize = groupBy(lines, (line) => line.size);
  const shown = tab === "semua" ? bySize : bySize.filter(([size]) => size === tab);
  const cut = pcs(lines.filter((line) => line.cutDone));
  const total = pcs(lines);
  const tailors = [...new Set(lines.flatMap((line) => (line.tailorName ? [line.tailorName] : [])))];

  const edit = async (line: PlanLineView, change: Partial<PlanLineView>, save: () => Promise<{ ok: boolean; error?: string }>) => {
    const before = Object.fromEntries(Object.keys(change).map((key) => [key, line[key as keyof PlanLineView]]));
    setError(null);
    setEdits((current) => ({ ...current, [line.id]: { ...current[line.id], ...change } }));
    const result = await save().catch(() => ({ ok: false, error: "Gagal menyimpan. Cek koneksi internet." }));
    if (!result.ok) {
      setError(result.error ?? "Gagal menyimpan.");
      setEdits((current) => ({ ...current, [line.id]: { ...current[line.id], ...before } }));
    }
  };
  const check = (line: PlanLineView, field: "cutDone" | "sewingPaid", value: boolean) =>
    edit(line, { [field]: value }, () => saveLineCheckbox({ planId: plan.plan.id, lineId: line.id, field, value }));

  return (
    <>
      <div className={own.facts}>
        <div className={own.fact}><span className="sub">Tanggal</span><b>{formatDateId(plan.plan.planDate)}</b></div>
        <div className={own.fact}><span className="sub">Total</span><b>{formatQty(total)} pcs</b></div>
        <div className={own.fact}><span className="sub">Kain</span><b>{whole(fabricNeeds(lines).reduce((sum, row) => sum + row.need, 0))} yard</b></div>
        <div className={own.progress}>
          <span className="sub">Sudah dipotong {formatQty(cut)} dari {formatQty(total)} pcs</span>
          <div className="bar" role="progressbar" aria-label="Sudah dipotong" aria-valuemin={0} aria-valuemax={total} aria-valuenow={cut}>
            <i style={{ width: `${total ? (cut / total) * 100 : 0}%` }} />
          </div>
        </div>
      </div>
      {error ? <Note tone="danger">{error}</Note> : null}
      {plan.plan.status === "draft" || plan.plan.status === "reserved" ? (
        <Note tone="info">Centang potong aktif setelah PO dimulai. Klik Proses PO untuk menyetujui dan memulai. Kain berkurang otomatis saat dicentang.</Note>
      ) : null}
      <div className={`${styles.book} ${own.book}`} data-metric="mix">
        <div className={`${styles.grid} ${own.grid}`} tabIndex={0} role="region" aria-label={`Jadwal ${plan.plan.poNumber}`}>
          {tab === "kain" ? (
            <FabricTable plan={plan} yards={yards} />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Size</th>
                  <th className={styles.color}>Warna</th>
                  <th>Series</th>
                  <th className={styles.num}>Jumlah</th>
                  <th className={own.check}>Sudah potong</th>
                  <th className={own.check}>Dibayar jahit</th>
                  <th>Penjahit</th>
                </tr>
              </thead>
              {shown.map(([size, items]) => (
                <tbody key={size}>
                  {items.map((line, index) => {
                    const name = `${line.colorName} ${line.seriesName} size ${size}`;
                    return (
                      <tr key={line.id} className={line.cutDone ? own.done : undefined}>
                        {index === 0 ? (
                          <th scope="rowgroup" rowSpan={items.length} className={own.size}><span>{size}</span></th>
                        ) : null}
                        <th scope="row" className={styles.color}>
                          <span className={styles.swatch} style={{ background: line.colorHex }} />
                          {line.colorName}
                          <span className={own.code}>{line.fabricCode}</span>
                        </th>
                        <td>{line.productName === "Thobe" ? line.seriesName : line.productName}</td>
                        <td className={`${styles.num} ${styles.strong}`}>{line.qty}</td>
                        <td className={own.check}>
                          <input
                            type="checkbox"
                            aria-label={`Sudah potong ${name}`}
                            checked={line.cutDone}
                            // Baju yang sudah turun ke rak pasti sudah dipotong.
                            disabled={!canEdit || !running || received.has(line.id)}
                            onChange={(event) => check(line, "cutDone", event.target.checked)}
                          />
                        </td>
                        <td className={own.check}>
                          <input
                            type="checkbox"
                            aria-label={`Dibayar jahit ${name}`}
                            checked={line.sewingPaid}
                            disabled={!canEdit}
                            onChange={(event) => check(line, "sewingPaid", event.target.checked)}
                          />
                        </td>
                        <td className={own.field}>
                          <input
                            key={line.tailorName ?? ""}
                            list="penjahit"
                            maxLength={80}
                            aria-label={`Penjahit ${name}`}
                            defaultValue={line.tailorName ?? ""}
                            readOnly={!canEdit}
                            onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
                            onBlur={(event) => {
                              const tailorName = event.target.value.trim() || null;
                              if (tailorName === (line.tailorName || null)) return;
                              void edit(line, { tailorName }, () =>
                                saveTailor({ planId: plan.plan.id, lineId: line.id, tailorName: tailorName ?? undefined }),
                              );
                            }}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              ))}
              <tfoot>
                <tr className={styles.total}>
                  <th />
                  <th className={styles.color}>TOTAL</th>
                  <td />
                  <td className={styles.num}>{formatQty(shown.reduce((sum, [, items]) => sum + pcs(items), 0))}</td>
                  <td className={styles.num}>{formatQty(shown.reduce((sum, [, items]) => sum + pcs(items.filter((line) => line.cutDone)), 0))}</td>
                  <td className={styles.num}>{formatQty(shown.reduce((sum, [, items]) => sum + pcs(items.filter((line) => line.sewingPaid)), 0))}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          )}
        </div>
        <SizeTabs
          value={tab}
          onChange={setTab}
          items={[
            { value: "semua", label: "Semua", count: total },
            ...bySize.map(([size, items]) => ({ value: size, label: size, count: pcs(items) })),
            { value: "kain", label: "Kain per warna" },
          ]}
        />
      </div>
      <datalist id="penjahit">{tailors.map((name) => <option key={name} value={name} />)}</datalist>
    </>
  );
}
