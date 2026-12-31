"use client";

import { useState, useTransition } from "react";
import { Button, Field, Input, Textarea } from "@/components/ui/controls";
import { Drawer } from "@/components/ui/Drawer";
import { Note } from "@/components/ui/primitives";
import { finishBatch } from "../actions";
import type { FinishingGroup } from "../queries";
import styles from "./finishing.module.css";

const CHECKS = [
  ["turun", "Sudah dihitung ulang dan turun"],
  ["rak", "Sudah masuk rak"],
  ["sistem", "Sudah diinput ke sistem office"],
] as const;

export function FinishDrawer({ group, onClose }: { group: FinishingGroup; onClose: () => void }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const lines = group.lines.filter((line) => line.left > 0);
  const [qty, setQty] = useState<Record<string, string>>(() =>
    Object.fromEntries(lines.map((line) => [line.id, String(line.left)])),
  );
  const partial = lines.some((line) => Number(qty[line.id] || 0) < line.left);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await finishBatch({
        planId: group.planId,
        colorId: group.colorId,
        size: group.size,
        items: lines.map((line) => ({ lineId: line.id, qty: qty[line.id] || 0 })),
        note: form.get("note") ?? undefined,
        checked: CHECKS.every(([name]) => form.get(name) === "on"),
      });
      if (result.ok) onClose();
      else setError(result.error);
    });
  };

  return (
    <Drawer
      open
      onClose={onClose}
      title={`${group.colorName}, size ${group.size}`}
      variant="bottom"
      footer={
        <>
          <Button onClick={onClose} disabled={pending}>Batal</Button>
          <Button type="submit" form="finish-form" variant="primary" disabled={pending}>
            {pending ? "Menyimpan…" : "Simpan"}
          </Button>
        </>
      }
    >
      <form id="finish-form" onSubmit={submit} className="col" style={{ gap: 16 }}>
        {error ? <Note tone="danger">{error}</Note> : null}
        {lines.map((line) => (
          <Field
            key={line.id}
            label={`${line.product} ${line.series}`}
            htmlFor={`finish-${line.id}`}
            hint={`Sisa jadwal ${line.left} pcs`}
          >
            <Input
              id={`finish-${line.id}`}
              type="number"
              min="0"
              max={line.left}
              step="1"
              inputMode="numeric"
              required
              value={qty[line.id]}
              onChange={(event) => setQty((current) => ({ ...current, [line.id]: event.target.value }))}
            />
          </Field>
        ))}
        {partial ? (
          <Field
            label="Catatan turun sebagian"
            htmlFor="finish-note"
            hint="Tulis alasan, siapa yang menyetujui, dan kapan sisanya turun."
          >
            <Textarea id="finish-note" name="note" rows={3} maxLength={300} required />
          </Field>
        ) : null}
        <fieldset className={styles.checks}>
          {CHECKS.map(([name, label]) => (
            <label key={name} className={styles.confirm}>
              <input type="checkbox" name={name} required />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
      </form>
    </Drawer>
  );
}
