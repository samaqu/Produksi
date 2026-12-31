"use client";

import { Fragment, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, EmptyState } from "@/components/ui/primitives";
import styles from "@/features/inventory/components/sheet.module.css";
import own from "@/features/sheets/components/plan.module.css";
import { SizeTabs } from "@/features/sheets/components/SizeTabs";
import { formatQty } from "@/lib/format";
import type { FinishingGroup, FinishingLine, FinishingPlan } from "../queries";
import { FinishDrawer } from "./FinishDrawer";
import local from "./finishing.module.css";

type Show = "semua" | "belum" | "selesai";

const day = (at: string) => new Date(at).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });

function Status({ line }: { line: FinishingLine }) {
  if (line.left === 0) return <span className="b b-ok">Selesai</span>;
  if (line.left < line.qty) return <span className="b b-wr">Sisa {line.left}</span>;
  return <span className="b b-nt">Belum</span>;
}

/** Centang yang sudah lewat hanya tampilan; mencentang selalu lewat formulir supaya SOP-nya terisi. */
function Tick({ done, label }: { done: boolean; label: string }) {
  return (
    <td className={own.check} aria-label={`${label}: ${done ? "sudah" : "belum"}`}>
      {done ? <Icon name="check-circle" className={local.done} /> : <span className={styles.zero}>·</span>}
    </td>
  );
}

export function FinishingPage({ plans, canEdit }: { plans: FinishingPlan[]; canEdit: boolean }) {
  const [planId, setPlanId] = useState(plans[0]?.id);
  const [show, setShow] = useState<Show>("semua");
  const [size, setSize] = useState("semua");
  const [openKey, setOpenKey] = useState<string | null>(null);
  const plan = plans.find((item) => item.id === planId) ?? plans[0];

  if (!plan) {
    return (
      <>
        <PageHeader title="Cek Finishing" />
        <Card>
          <EmptyState title="Belum ada baju yang dikerjakan" description="Baju muncul di sini setelah jadwalnya berjalan dan sudah dipotong." />
        </Card>
      </>
    );
  }

  const count = (groups: FinishingGroup[], pick: (line: FinishingLine) => number) =>
    groups.reduce((sum, group) => sum + group.lines.reduce((part, line) => part + pick(line), 0), 0);
  const total = count(plan.groups, (line) => line.qty);
  const left = count(plan.groups, (line) => line.left);
  const finished = total - left;

  const sizes = [...new Set(plan.groups.map((group) => group.size))];
  const groups = plan.groups.filter(
    (group) =>
      (size === "semua" || group.size === size) &&
      (show === "semua" || (count([group], (line) => line.left) === 0) === (show === "selesai")),
  );
  const open = plan.groups.find((group) => group.key === openKey);

  return (
    <>
      <PageHeader title="Cek Finishing" subtitle="Thobe selesai jahit yang turun ke rak." />
      {plans.length > 1 ? (
        <div className={own.pos} role="group" aria-label="Pilih PO">
          {plans.map((item) => (
            <button key={item.id} type="button" className={own.po} aria-pressed={item.id === plan.id} onClick={() => { setPlanId(item.id); setSize("semua"); }}>
              {item.poNumber}
            </button>
          ))}
        </div>
      ) : null}
      <div className={own.facts}>
        <div className={own.fact}><span className="sub">PO</span><b>{plan.poNumber}</b></div>
        <div className={own.fact}><span className="sub">Selesai</span><b>{formatQty(finished)} pcs</b></div>
        <div className={own.fact}><span className="sub">Sisa</span><b>{formatQty(left)} pcs</b></div>
        <div className={own.progress}>
          <span className="sub">{formatQty(finished)} dari {formatQty(total)} pcs</span>
          <div className="bar" role="progressbar" aria-label="Kemajuan finishing" aria-valuemin={0} aria-valuemax={total} aria-valuenow={finished}>
            <i style={{ width: `${total ? (finished / total) * 100 : 0}%` }} />
          </div>
        </div>
        <div className="seg" role="group" aria-label="Saring status">
          {(["semua", "belum", "selesai"] as const).map((value) => (
            <button key={value} type="button" className={show === value ? "on" : ""} aria-pressed={show === value} onClick={() => setShow(value)}>
              {value === "semua" ? "Semua" : value === "belum" ? "Belum" : "Selesai"}
            </button>
          ))}
        </div>
      </div>
      <div className={`${styles.book} ${own.book} ${local.table}`} data-metric="mix">
        <div className={`${styles.grid} ${own.grid}`} tabIndex={0} role="region" aria-label={`Cek finishing ${plan.poNumber}`}>
          {groups.length === 0 ? (
            <EmptyState title={show === "belum" ? "Semua sudah masuk rak" : "Belum ada yang lengkap"} />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Size</th>
                  <th className={styles.color}>Warna</th>
                  <th>Series</th>
                  <th className={styles.num}>Jumlah</th>
                  <th className={own.check}>Turun lengkap</th>
                  <th>Tgl turun</th>
                  <th className={own.check}>Masuk rak</th>
                  <th className={own.check}>Input sistem</th>
                  <th>Paraf</th>
                  <th>Catatan</th>
                  <th>Status</th>
                </tr>
              </thead>
              {sizes
                .map((name) => groups.filter((group) => group.size === name))
                .filter((items) => items.length > 0)
                .map((items) => (
                  <tbody key={items[0]!.size}>
                    {items.map((group, groupIndex) => {
                      const waiting = group.lines.some((line) => line.left > 0);
                      return (
                        <Fragment key={group.key}>
                          {group.lines.map((line, index) => {
                            const done = line.left === 0;
                            const name = `${group.colorName} ${line.series} size ${group.size}`;
                            return (
                              <tr key={line.id} className={done ? own.done : undefined}>
                                {groupIndex === 0 && index === 0 ? (
                                  <th scope="rowgroup" rowSpan={count(items, () => 1)} className={own.size}><span>{group.size}</span></th>
                                ) : null}
                                {index === 0 ? (
                                  <th scope="rowgroup" rowSpan={group.lines.length} className={styles.color}>
                                    <span className={styles.swatch} style={{ background: group.hex }} />
                                    {group.colorName}
                                    <span className={own.code}>{group.fabricCode}</span>
                                  </th>
                                ) : null}
                                <td>{line.product === "Thobe" ? line.series : line.product}</td>
                                <td className={`${styles.num} ${styles.strong}`}>{line.qty}</td>
                                {waiting && canEdit ? (
                                  index === 0 ? (
                                    <td rowSpan={group.lines.length} className={own.check}>
                                      <button type="button" className={local.turun} aria-label={`Catat turun ${group.colorName} size ${group.size}`} onClick={() => setOpenKey(group.key)}>
                                        Turun
                                      </button>
                                    </td>
                                  ) : null
                                ) : (
                                  <Tick done={done} label={`Turun lengkap ${name}`} />
                                )}
                                <td>{line.last ? day(line.last.at) : ""}</td>
                                <Tick done={done} label={`Masuk rak ${name}`} />
                                <Tick done={done} label={`Input sistem ${name}`} />
                                <td>{line.last?.by ?? ""}</td>
                                <td><span className={own.note} title={line.last?.note ?? undefined}>{line.last?.note ?? ""}</span></td>
                                <td><Status line={line} /></td>
                              </tr>
                            );
                          })}
                        </Fragment>
                      );
                    })}
                  </tbody>
                ))}
              <tfoot>
                <tr className={styles.total}>
                  <th />
                  <th className={styles.color}>TOTAL</th>
                  <td />
                  <td className={styles.num}>{formatQty(count(groups, (line) => line.qty))}</td>
                  <td colSpan={6} />
                  <td>Sisa {formatQty(count(groups, (line) => line.left))}</td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
        <SizeTabs
          value={size}
          onChange={setSize}
          items={[
            { value: "semua", label: "Semua", count: total },
            ...sizes.map((name) => ({ value: name, label: name, count: count(plan.groups.filter((group) => group.size === name), (line) => line.qty) })),
          ]}
        />
      </div>
      <details className={own.sop}>
        <summary>SOP turun ke rak</summary>
        <ol>
          <li>Jiharkah dan Nahawand dihitung masing-masing, tapi satu size dan satu warna harus turun bersamaan sesuai jumlah jadwal.</li>
          <li>Tidak boleh sebagian, kecuali urgent. Tulis di catatan: jumlah yang turun, alasan, siapa yang menyetujui, dan kapan sisanya.</li>
          <li>Hitung ulang, masukkan ke rak, input ke sistem office, baru dicentang.</li>
        </ol>
      </details>
      {open ? <FinishDrawer key={open.key} group={open} onClose={() => setOpenKey(null)} /> : null}
    </>
  );
}
