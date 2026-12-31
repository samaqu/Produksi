"use client";

import { useState } from "react";
import { Button } from "@/components/ui/controls";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, EmptyState } from "@/components/ui/primitives";
import { formatQty } from "@/lib/format";
import type { FinishingGroup, FinishingPlan } from "../queries";
import { FinishDrawer } from "./FinishDrawer";
import styles from "./finishing.module.css";

const leftOf = (group: FinishingGroup) => group.lines.reduce((sum, line) => sum + line.left, 0);

export function FinishingPage({ plans, canEdit }: { plans: FinishingPlan[]; canEdit: boolean }) {
  const [planId, setPlanId] = useState(plans[0]?.id);
  const [show, setShow] = useState<"belum" | "selesai">("belum");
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

  const lines = plan.groups.flatMap((group) => group.lines);
  const total = lines.reduce((sum, line) => sum + line.qty, 0);
  const passed = lines.reduce((sum, line) => sum + line.passed, 0);
  const left = lines.reduce((sum, line) => sum + line.left, 0);
  const groups = plan.groups.filter((group) => (show === "belum" ? leftOf(group) > 0 : leftOf(group) === 0));
  const open = plan.groups.find((group) => group.key === openKey);

  return (
    <>
      <PageHeader title="Cek Finishing" subtitle="Baju selesai jahit yang turun ke rak. WIP berkurang di sini, stok rak bertambah setelah diinput ke office." />
      {plans.length > 1 ? (
        <div className="scroller" role="group" aria-label="Pilih PO">
          {plans.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`chip ${item.id === plan.id ? "on" : ""}`}
              aria-pressed={item.id === plan.id}
              onClick={() => setPlanId(item.id)}
            >
              {item.poNumber}
            </button>
          ))}
        </div>
      ) : null}
      <Card className="pad col">
        <div className="row sp">
          <b>{plan.poNumber}</b>
          <span className="sub">{formatQty(passed)} dari {formatQty(total)} pcs masuk rak, sisa {formatQty(left)}</span>
        </div>
        <div className="bar" role="progressbar" aria-label="Kemajuan finishing" aria-valuemin={0} aria-valuemax={total} aria-valuenow={passed}>
          <i style={{ width: `${total ? (passed / total) * 100 : 0}%`, background: "var(--ok)" }} />
        </div>
        <p className="sub">
          Satu warna dan satu size turun bersamaan, lengkap semua series-nya. Turun sebagian hanya kalau urgent dan wajib ada catatan.
        </p>
      </Card>
      <div className="scroller" role="group" aria-label="Saring status">
        {(["belum", "selesai"] as const).map((value) => (
          <button
            key={value}
            type="button"
            className={`chip ${show === value ? "on" : ""}`}
            aria-pressed={show === value}
            onClick={() => setShow(value)}
          >
            {value === "belum" ? "Belum turun" : "Sudah lengkap"}
          </button>
        ))}
      </div>
      {groups.length === 0 ? (
        <Card>
          <EmptyState title={show === "belum" ? "Semua sudah masuk rak" : "Belum ada yang lengkap"} />
        </Card>
      ) : (
        [...new Set(groups.map((group) => group.size))].map((size) => (
          <Card key={size}>
            <h2 className={`h2 ${styles.size}`}>Size {size}</h2>
            {groups
              .filter((group) => group.size === size)
              .map((group) => (
                <div className={`li ${styles.row}`} key={group.key}>
                  <span className={styles.dot} style={{ background: group.hex }} />
                  <div className={`grow ${styles.info}`}>
                    <b>{group.colorName}</b> <span className="sub">{group.fabricCode}</span>
                    <div className="sub">
                      {group.lines
                        .map((line) => `${line.series} ${line.left > 0 ? `sisa ${line.left} dari ${line.qty}` : `${line.passed} masuk`}`)
                        .join(", ")}
                    </div>
                    {group.last ? (
                      <div className="sub">
                        {[
                          `Terakhir ${new Date(group.last.at).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" })}`,
                          group.last.by,
                          group.last.note,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </div>
                    ) : null}
                  </div>
                  {leftOf(group) === 0 ? (
                    <span className="b b-ok">Lengkap</span>
                  ) : canEdit ? (
                    <Button size="sm" onClick={() => setOpenKey(group.key)}>Turun ke rak</Button>
                  ) : (
                    <span className="b b-nt">Belum</span>
                  )}
                </div>
              ))}
          </Card>
        ))
      )}
      {open ? <FinishDrawer key={open.key} group={open} onClose={() => setOpenKey(null)} /> : null}
    </>
  );
}
