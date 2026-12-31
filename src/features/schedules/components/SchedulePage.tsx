"use client";

import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { Button, ButtonLink } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icons";
import { Drawer } from "@/components/ui/Drawer";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, EmptyState, Note, Swatch } from "@/components/ui/primitives";
import { formatQty, formatDateId } from "@/lib/format";
import { advancePlan, receivePlanResult } from "../actions";
import type { PlanStatus } from "@/db/schema";
import own from "@/features/sheets/components/plan.module.css";
import { CutSheet, fabricNeeds } from "./CutSheet";
import type { PlanDetail, ScheduleData } from "../queries";
import styles from "./schedule.module.css";

const STATUS: Record<PlanStatus, { label: string; tone: string }> = {
  draft: { label: "Draft", tone: "b b-nt" },
  reserved: { label: "Dicadangkan", tone: "b b-jd" },
  running: { label: "Berjalan", tone: "b b-run" },
  done: { label: "Selesai", tone: "b b-ok" },
  cancelled: { label: "Batal", tone: "b b-nt" },
};

type InnerTab = "bahan" | "hasil";

function PrintPreview({
  plan,
  onClose,
}: {
  plan: PlanDetail;
  onClose: () => void;
}) {
  const groups = groupedStatic(plan);
  const needs = fabricNeeds(plan.lines);
  return (
    <div className={styles.printOverlay} role="dialog" aria-modal="true" aria-label="Pratinjau lembar potong">
      <div className={styles.printBar}>
        <span className={styles.printBarTitle}>Pratinjau lembar potong</span>
        <Button variant="secondary" onClick={onClose}>Tutup</Button>
        <Button variant="primary" onClick={() => window.print()}>
          <Icon name="printer" size={16} /> Cetak
        </Button>
      </div>
      <article className={styles.paper} aria-label={`Lembar potong ${plan.plan.poNumber}`}>
        <div className={styles.paperHead}>
          <div>
            <div className={styles.paperBrand}>SAMAQU</div>
            <h1 className={styles.paperTitle}>LEMBAR POTONG</h1>
            {plan.plan.note ? <div className={styles.paperNote}>{plan.plan.note}</div> : null}
          </div>
          <div className={styles.paperMeta}>
            <b>{plan.plan.poNumber}</b><br />
            Tanggal: {formatDateId(plan.plan.planDate)}<br />
            Total: <b>{plan.lines.reduce((n, l) => n + l.qty, 0)} pcs</b> · {plan.lines.length} baris
          </div>
        </div>
        {groups.map(([size, lines]) => (
          <section className={styles.paperGroup} key={size}>
            <div className={styles.paperGroupHead}>
              <span>{lines[0]?.productName} · SIZE {size}</span>
              <span>{lines.reduce((n, l) => n + l.qty, 0)} pcs</span>
            </div>
            <div className={`${styles.paperRow} ${styles.paperRowHead}`}>
              <span>Warna (kain)</span><span>Series</span><span className={styles.right}>Jumlah</span><span className={styles.center}>Potong</span><span className={styles.center}>Dibayar jahit</span><span>Penjahit</span>
            </div>
            {lines.map((l) => (
              <div className={styles.paperRow} key={l.id}>
                <span>{l.colorName} ({l.fabricCode})</span>
                <span>{l.seriesName ?? "Tanpa series"}</span>
                <span className={styles.right}>{l.qty}</span>
                <span className={styles.center}><i className={styles.box} /></span>
                <span className={styles.center}><i className={styles.box} /></span>
                <span>{l.tailorName ?? ""}</span>
              </div>
            ))}
          </section>
        ))}
        <div className={styles.paperTotal}><span>TOTAL</span><b>{plan.lines.reduce((n, l) => n + l.qty, 0)} pcs</b></div>
        <section className={styles.paperGroup}>
          <div className={styles.paperGroupHead}>
            <span>TOTAL KAIN PER WARNA</span>
            <span>{formatQty(Math.round(needs.reduce((n, row) => n + row.need, 0)))} yard</span>
          </div>
          {needs.map((row) => (
            <div className={styles.paperFabric} key={row.colorId}>
              <span>{row.name} ({row.code})</span>
              <span>{row.qty} pcs</span>
              <span>{formatQty(Math.round(row.need))} yard</span>
            </div>
          ))}
        </section>
        <div className={styles.paperSign}><div>Dibuat oleh</div><div>Diterima bagian potong</div><div>Diperiksa</div></div>
      </article>
    </div>
  );
}

function groupedStatic(plan: PlanDetail) {
  const map = new Map<string, typeof plan.lines>();
  for (const line of plan.lines) {
    const list = map.get(line.size) ?? [];
    list.push(line);
    map.set(line.size, list);
  }
  return Array.from(map.entries());
}

export function SchedulePage({
  data,
  yards,
  canEdit,
}: {
  data: ScheduleData;
  /** Sisa kain per warna. */
  yards: Record<string, number>;
  canEdit: boolean;
}) {
  // PO yang sedang dikerjakan dibuka duluan.
  const [selectedId, setSelectedId] = useState(() => (data.plans.find((item) => item.plan.status === "running") ?? data.plans[0])?.plan.id);
  const [open, setOpen] = useState<"proses" | "cetak" | null>(null);
  const [inner, setInner] = useState<InnerTab>("bahan");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locals, setLocals] = useState<Record<string, Record<string, string>>>({});
  const selected = data.plans.find((item) => item.plan.id === selectedId);

  const resultsByLine = useMemo(() => {
    const map = new Map<string, { pass: number; defect: number }>();
    for (const plan of data.plans) {
      for (const r of plan.results) {
        const cur = map.get(r.planLineId) ?? { pass: 0, defect: 0 };
        cur.pass += r.passQty;
        cur.defect += r.defectQty;
        map.set(r.planLineId, cur);
      }
    }
    return map;
  }, [data.plans]);

  const advance = async (planId: string, to: string) => {
    setSaving(true);
    setError(null);
    const result = await advancePlan({ planId, to });
    setSaving(false);
    if (!result.ok) setError(result.error);
  };

  return (
    <>
      <PageHeader
        title="Jadwal Cetak"
        subtitle="Lembar potong per size, dari Input Jadwal."
        actions={
          <>
            {canEdit ? <ButtonLink icon="plus" href="/input-jadwal?po=baru">PO baru</ButtonLink> : null}
            {selected ? <Button icon="printer" onClick={() => setOpen("cetak")}>Cetak</Button> : null}
            {selected ? <Button variant="primary" onClick={() => setOpen("proses")}>Proses PO</Button> : null}
          </>
        }
      />
      {selected ? (
        <>
          <div className={own.pos} role="group" aria-label="Pilih PO">
            {data.plans.map(({ plan }) => (
              <button key={plan.id} type="button" className={own.po} aria-pressed={plan.id === selected.plan.id} onClick={() => setSelectedId(plan.id)}>
                {plan.poNumber}
                <span className={STATUS[plan.status].tone}>{STATUS[plan.status].label}</span>
              </button>
            ))}
          </div>
          <CutSheet key={selected.plan.id} plan={selected} yards={yards} canEdit={canEdit} />
        </>
      ) : (
        <Card>
          <EmptyState title="Belum ada jadwal" description="Buat PO dulu di Input Jadwal." />
        </Card>
      )}
      {selected && open === "proses" ? (
        <PlanDetailDrawer
          plan={selected}
          onClose={() => {
            setOpen(null);
            setError(null);
          }}
          error={error}
          saving={saving}
          canEdit={canEdit}
          onAdvance={(to) => advance(selected.plan.id, to)}
          resultsByLine={resultsByLine}
          innerTab={inner}
          setInnerTab={setInner}
          locals={locals}
          setLocals={setLocals}
        />
      ) : null}
      {selected && open === "cetak" ? <PrintPreview plan={selected} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

function PlanDetailDrawer({
  plan,
  onClose,
  error,
  saving,
  canEdit,
  onAdvance,
  resultsByLine,
  innerTab,
  setInnerTab,
  locals,
  setLocals,
}: {
  plan: PlanDetail;
  onClose: () => void;
  error: string | null;
  saving: boolean;
  canEdit: boolean;
  onAdvance: (to: string) => void;
  resultsByLine: Map<string, { pass: number; defect: number }>;
  innerTab: InnerTab;
  setInnerTab: (t: InnerTab) => void;
  locals: Record<string, Record<string, string>>;
  setLocals: Dispatch<SetStateAction<Record<string, Record<string, string>>>>;
}) {
  const [saveState, setSaveState] = useState<
    Record<string, "saving" | "saved" | "error">
  >({});
  const saveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const saveMsgTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const localsRef = useRef(locals);
  const resultsRef = useRef(resultsByLine);

  useEffect(() => {
    localsRef.current = locals;
  }, [locals]);

  useEffect(() => {
    resultsRef.current = resultsByLine;
  }, [resultsByLine]);

  useEffect(() => {
    return () => {
      for (const t of Object.values(saveTimers.current)) clearTimeout(t);
      for (const t of Object.values(saveMsgTimers.current)) clearTimeout(t);
    };
  }, []);

  const saveLabel: Record<string, string> = {
    draft: "Setujui dan cadangkan bahan",
    reserved: "Mulai produksi",
    running: "Tandai selesai",
    done: "",
    cancelled: "",
  };
  const primaryAction = canEdit ? saveLabel[plan.plan.status] : "";

  const scheduleSave = (lineId: string, nextLocals?: Record<string, string>) => {
    if (saveTimers.current[lineId]) clearTimeout(saveTimers.current[lineId]);
    saveTimers.current[lineId] = setTimeout(async () => {
      const l = nextLocals ?? localsRef.current[lineId] ?? {};
      const res = resultsRef.current.get(lineId) ?? { pass: 0, defect: 0 };
      const pass = Number(l.pass ?? res.pass);
      const defect = Number(l.defect ?? res.defect);
      setSaveState((s) => ({ ...s, [lineId]: "saving" }));
      const out = await receivePlanResult({
        planId: plan.plan.id,
        planLineId: lineId,
        pass,
        defect,
        defectReason: defect > 0 ? (l.reason ?? "") : undefined,
        defectAction:
          defect > 0
            ? ((l.action as "repair" | "reject") || "repair")
            : undefined,
      });
      setSaveState((s) => ({ ...s, [lineId]: out.ok ? "saved" : "error" }));
      if (out.ok) {
        setLocals((prev) => {
          const copy = { ...prev };
          delete copy[lineId];
          return copy;
        });
      }
      if (saveMsgTimers.current[lineId]) clearTimeout(saveMsgTimers.current[lineId]);
      saveMsgTimers.current[lineId] = setTimeout(() => {
        setSaveState((s) => {
          if (s[lineId] === "saving") return s;
          const { [lineId]: _, ...rest } = s;
          return rest;
        });
      }, 1800);
    }, 600);
  };

  const totalTarget = plan.lines.reduce((n, l) => n + l.qty, 0);
  const totalPass = plan.lines.reduce(
    (n, l) => n + (resultsByLine.get(l.id)?.pass ?? 0),
    0,
  );
  const totalDefect = plan.lines.reduce(
    (n, l) => n + (resultsByLine.get(l.id)?.defect ?? 0),
    0,
  );
  const selisih = plan.lines.reduce((n, l) => {
    const r = resultsByLine.get(l.id) ?? { pass: 0, defect: 0 };
    const used = r.pass + r.defect;
    return n + Math.max(0, l.qty - used);
  }, 0);

  return (
    <Drawer
      open
      onClose={onClose}
      variant="xl"
      eyebrow="Proses PO"
      title={`${plan.plan.poNumber} · ${plan.lines.reduce((n, l) => n + l.qty, 0)} pcs ${Array.from(new Set(plan.lines.map((l) => l.productName))).join(", ")}`}
      titleAside={
        <span className={STATUS[plan.plan.status].tone}>{STATUS[plan.plan.status].label}</span>
      }
      headerAside={
        <div className="seg" role="group" aria-label="Isi jadwal">
          <button
            type="button"
            className={innerTab === "bahan" ? "on" : ""}
            onClick={() => setInnerTab("bahan")}
          >
            Bahan
          </button>
          <button
            type="button"
            className={innerTab === "hasil" ? "on" : ""}
            onClick={() => setInnerTab("hasil")}
          >
            Terima hasil
          </button>
        </div>
      }
      bodyClassName={styles.bodyFlush}
      footer={
        <>
          {primaryAction ? (
            <Button
              variant="primary"
              disabled={saving}
              onClick={() =>
                plan.plan.status === "draft"
                  ? onAdvance("reserved")
                  : plan.plan.status === "reserved"
                    ? onAdvance("running")
                    : plan.plan.status === "running"
                      ? onAdvance("done")
                      : undefined
              }
            >
              {saving ? "Memproses…" : primaryAction}
            </Button>
          ) : null}
        </>
      }
    >
      {error ? <Note tone="danger">{error}</Note> : null}

      {innerTab === "bahan" ? (
        <div className="col pad" style={{ gap: 12, paddingTop: 12 }}>
          <Note tone="info">
            Jumlah tiap baris × Bahan per Pcs produknya, digabung per kode dari
            Komponen.
          </Note>
          <div>
            <h3 className="h3">Bahan yang dibutuhkan</h3>
            {plan.requirements.length === 0 ? <p className="sub">Bahan dihitung setelah PO disetujui.</p> : null}
          </div>
          <div className={styles.kbWrap}>
            <div
              className={styles.kbHead}
              style={{ gridTemplateColumns: "minmax(0,1fr) 60px minmax(0,1.1fr) 84px 84px minmax(0,1.5fr)" }}
            >
              <span>Bahan</span>
              <span>Kode</span>
              <span>Untuk warna</span>
              <span>Butuh</span>
              <span>Stok</span>
              <span>Keterangan</span>
            </div>
            {plan.requirements.map((req) => (
              <div
                className={styles.kbRow}
                style={{ gridTemplateColumns: "minmax(0,1fr) 60px minmax(0,1.1fr) 84px 84px minmax(0,1.5fr)" }}
                key={req.materialId}
              >
                <span style={{ fontWeight: 600 }}>{req.name ?? req.code}</span>
                <span className="code">{req.code ?? "—"}</span>
                <span className="sub">{req.colors.join(", ") || "—"}</span>
                <span className="num">
                  {formatQty(req.requiredQty)} {req.unit}
                </span>
                <span className="num" style={{ color: "var(--ink2)" }}>
                  {formatQty(req.stock)}
                </span>
                <span>
                  {req.status === "cukup" ? (
                    <span className="b b-ok">Cukup</span>
                  ) : req.status === "kurang" ? (
                    <span className="b b-no">Kurang</span>
                  ) : req.status === "cadangan" ? (
                    <span className="b b-wr">Pakai cadangan</span>
                  ) : (
                    <span className="sub">—</span>
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {innerTab === "hasil" ? (
        <div className="col pad" style={{ gap: 12 }}>
          <Note tone="info">
            Setiap baris harus cocok: lolos + defect = jumlah di jadwal. Boleh
            diisi bertahap. Hanya yang lolos yang masuk rak barang jadi.
          </Note>

          {selisih > 0 ? (
            <Note tone="danger">
              Belum bisa ditandai selesai. Masih ada selisih {selisih} pcs. Isi
              hasil yang belum diterima dulu.
            </Note>
          ) : null}

          <div className={styles.resultCards}>
            <div className={styles.resultCard}>
              <span className="lbl">Target</span>
              <b className="num">{totalTarget}</b>
            </div>
            <div className={styles.resultCard}>
              <span className="lbl">Lolos, masuk rak</span>
              <b className="num" style={{ color: "var(--ok)" }}>
                {totalPass}
              </b>
            </div>
            <div className={styles.resultCard}>
              <span className="lbl">Defect</span>
              <b className="num" style={{ color: "var(--no)" }}>
                {totalDefect}
              </b>
            </div>
            <div className={styles.resultCard}>
              <span className="lbl">Belum diterima</span>
              <b className="num">{selisih}</b>
            </div>
          </div>

          {groupedStatic(plan).map(([size, lines]) => (
            <section className={styles.sizeSection} key={size}>
              <div className={styles.sizeHead}>
                <span className={styles.sizeTag}>{size}</span>
                <b>{lines[0]?.productName}</b>
                <span className="sub">
                  {lines.reduce((n, l) => n + l.qty, 0)} pcs
                </span>
              </div>
              <div className={styles.hsHead} aria-hidden="true">
                <span>Warna</span>
                <span>Series</span>
                <span className={styles.r}>Target</span>
                <span>Lolos</span>
                <span>Defect</span>
                <span className={styles.r}>Belum</span>
                <span>Status</span>
              </div>
              {lines.map((line) => {
                const res = resultsByLine.get(line.id) ?? { pass: 0, defect: 0 };
                const l = locals[line.id] ?? {};
                const passVal = Number(l.pass ?? res.pass);
                const defectVal = Number(l.defect ?? res.defect);
                const belum = Math.max(0, line.qty - passVal - defectVal);
                const totalEntered = passVal + defectVal;
                const statusEl =
                  totalEntered === 0 ? (
                    <span className="sub">—</span>
                  ) : totalEntered === line.qty ? (
                    <span className="b b-ok">
                      <Icon name="check-circle" />
                      Cocok
                    </span>
                  ) : totalEntered < line.qty ? (
                    <span className="b b-wr">
                      <Icon name="alert-triangle" />
                      Kurang {line.qty - totalEntered}
                    </span>
                  ) : (
                    <span className="b b-no">
                      <Icon name="octagon-x" />
                      Lebih {totalEntered - line.qty}
                    </span>
                  );
                const st = saveState[line.id];
                const commit = (next: Record<string, string>) => {
                  setLocals((prev) => ({ ...prev, [line.id]: next }));
                  scheduleSave(line.id, next);
                };
                return (
                  <div className={styles.hsRowWrap} key={line.id}>
                    <div className={styles.hsRow}>
                      <span title={`${line.colorName} (${line.fabricCode})`}>
                        <Swatch color={line.colorHex} size={14} label={line.colorName} />
                        {line.colorName}
                        <span className="sub"> ({line.fabricCode})</span>
                      </span>
                      <span>{line.seriesName}</span>
                      <span className={`${styles.r} num`}>
                        <b>{line.qty}</b>
                      </span>
                      <span>
                        <input
                          className={styles.hin}
                          inputMode="numeric"
                          value={l.pass ?? String(res.pass)}
                          onChange={(e) =>
                            setLocals((prev) => ({
                              ...prev,
                              [line.id]: {
                                ...(prev[line.id] ?? {}),
                                pass: e.target.value.replace(/\D/g, ""),
                              },
                            }))
                          }
                          onBlur={(e) =>
                            scheduleSave(line.id, {
                              ...(localsRef.current[line.id] ?? {}),
                              pass: e.target.value.replace(/\D/g, ""),
                            })
                          }
                          aria-label={`Lolos ${line.colorName} ${line.seriesName} size ${line.size}`}
                        />
                      </span>
                      <span>
                        <input
                          className={styles.hin}
                          inputMode="numeric"
                          value={l.defect ?? String(res.defect)}
                          onChange={(e) => {
                            const defect = e.target.value.replace(/\D/g, "");
                            setLocals((prev) => ({
                              ...prev,
                              [line.id]: {
                                ...(prev[line.id] ?? {}),
                                defect,
                                action: prev[line.id]?.action ?? "repair",
                              },
                            }));
                          }}
                          onBlur={(e) =>
                            scheduleSave(line.id, {
                              ...(localsRef.current[line.id] ?? {}),
                              defect: e.target.value.replace(/\D/g, ""),
                              action: localsRef.current[line.id]?.action ?? "repair",
                            })
                          }
                          aria-label={`Defect ${line.colorName} ${line.seriesName} size ${line.size}`}
                        />
                      </span>
                      <span className={`${styles.r} num`}>{belum}</span>
                      <span>
                        {statusEl}
                        {st ? (
                          <span
                            className={`${styles.saveState} ${
                              st === "saved"
                                ? styles.saveStateOk
                                : st === "error"
                                  ? styles.saveStateErr
                                  : ""
                            }`}
                          >
                            {st === "saving" ? "Menyimpan…" : st === "saved" ? "Tersimpan" : "Gagal simpan"}
                          </span>
                        ) : null}
                      </span>
                    </div>
                    {defectVal > 0 ? (
                      <div className={styles.hal}>
                        <span className="sub" style={{ whiteSpace: "nowrap" }}>
                          Alasan defect
                        </span>
                        <input
                          className={`in ${styles.halInput}`}
                          placeholder="Alasan defect"
                          value={l.reason ?? ""}
                          onChange={(e) =>
                            setLocals((prev) => ({
                              ...prev,
                              [line.id]: {
                                ...(prev[line.id] ?? {}),
                                reason: e.target.value,
                              },
                            }))
                          }
                          onBlur={(e) =>
                            scheduleSave(line.id, {
                              ...(localsRef.current[line.id] ?? {}),
                              reason: e.target.value,
                            })
                          }
                          aria-label={`Alasan defect ${line.colorName} ${line.seriesName} size ${line.size}`}
                        />
                        <select
                          className={`in ${styles.halSelect}`}
                          value={l.action ?? "repair"}
                          onChange={(e) => {
                            const next = { ...(locals[line.id] ?? {}), action: e.target.value };
                            setLocals((prev) => ({ ...prev, [line.id]: next }));
                            scheduleSave(line.id, next);
                          }}
                          aria-label={`Tindak lanjut defect ${line.colorName} ${line.seriesName} size ${line.size}`}
                        >
                          <option value="repair">Perbaikan</option>
                          <option value="reject">Reject</option>
                        </select>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </section>
          ))}
        </div>
      ) : null}

    </Drawer>
  );
}