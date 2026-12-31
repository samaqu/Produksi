"use client";

import { useState, useTransition } from "react";
import { Button, Field, Input, Select, Textarea } from "@/components/ui/controls";
import { Drawer } from "@/components/ui/Drawer";
import { Note } from "@/components/ui/primitives";
import { formatQty } from "@/lib/format";
import { recordFabric } from "../actions";
import type { FabricData } from "../queries";

export function FabricDrawer({
  kind,
  stock,
  onClose,
}: {
  kind: "in" | "out";
  stock: FabricData["stock"];
  onClose: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const title = kind === "in" ? "Catat kain masuk" : "Catat kain keluar";

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setError(null);
    startTransition(async () => {
      const result = await recordFabric({ ...values, kind });
      if (result.ok) onClose();
      else setError(result.error);
    });
  };

  return (
    <Drawer
      open
      onClose={onClose}
      title={title}
      variant="bottom"
      footer={
        <>
          <Button onClick={onClose} disabled={pending}>Batal</Button>
          <Button type="submit" form="fabric-form" variant="primary" disabled={pending}>
            {pending ? "Menyimpan…" : "Simpan"}
          </Button>
        </>
      }
    >
      <form id="fabric-form" onSubmit={submit} className="col" style={{ gap: 16 }}>
        {error ? <Note tone="danger">{error}</Note> : null}
        {kind === "out" ? (
          <Note tone="info">Kain untuk PO berkurang sendiri saat Sudah potong dicentang di Jadwal Cetak. Di sini hanya untuk pemakaian lain.</Note>
        ) : null}
        <Field label="Tanggal" htmlFor="fabric-date">
          <Input
            id="fabric-date"
            name="date"
            type="date"
            defaultValue={new Date().toLocaleDateString("en-CA")}
            required
          />
        </Field>
        <Field label="Warna kain" htmlFor="fabric-color">
          <Select id="fabric-color" name="colorId" required>
            {stock.map((item) => (
              <option key={item.colorId} value={item.colorId}>
                {item.fabricCode} {item.colorName}, sisa {formatQty(item.yards)} yard
              </option>
            ))}
          </Select>
        </Field>
        <div className="g2">
          <Field label="Yard" htmlFor="fabric-yards">
            <Input id="fabric-yards" name="yards" type="number" min="0.01" step="0.01" inputMode="decimal" required />
          </Field>
          <Field label={kind === "in" ? "Jumlah roll" : "Roll yang habis"} htmlFor="fabric-rolls">
            <Input id="fabric-rolls" name="rolls" type="number" min="0" step="1" inputMode="numeric" defaultValue="0" required />
          </Field>
        </div>
        <Field label="Catatan (opsional)" htmlFor="fabric-note">
          <Textarea id="fabric-note" name="note" rows={2} maxLength={200} />
        </Field>
      </form>
    </Drawer>
  );
}
