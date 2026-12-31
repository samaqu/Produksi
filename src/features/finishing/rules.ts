import { z } from "zod";

export const finishBatchSchema = z.object({
  planId: z.string().uuid(),
  colorId: z.string().uuid(),
  size: z.string().min(1).max(10),
  items: z.array(z.object({ lineId: z.string().uuid(), qty: z.coerce.number().int("Jumlah harus angka bulat").min(0) })).min(1),
  note: z.string().trim().max(300).optional(),
  checked: z.literal(true, "Centang dulu setelah dihitung ulang, masuk rak, dan diinput ke office."),
});

export type FinishItem = { lineId: string; qty: number };

/** SOP: satu warna + satu size turun bersamaan dan lengkap. Turun sebagian hanya boleh kalau ada catatannya. */
export function checkFinishing(
  remaining: Map<string, number>,
  items: FinishItem[],
  note: string | undefined,
): { ok: true } | { ok: false; error: string } {
  const asked = new Map(items.map((item) => [item.lineId, item.qty]));
  if (asked.size !== items.length || items.some((item) => !remaining.has(item.lineId))) {
    return { ok: false, error: "Baris jadwal berubah. Muat ulang halaman ini." };
  }
  if (items.some((item) => item.qty > remaining.get(item.lineId)!)) {
    return { ok: false, error: "Jumlah turun melebihi sisa jadwal." };
  }
  if (items.every((item) => item.qty === 0)) {
    return { ok: false, error: "Isi jumlah yang turun." };
  }
  const partial = [...remaining].some(([lineId, left]) => (asked.get(lineId) ?? 0) < left);
  if (partial && !note?.trim()) {
    return {
      ok: false,
      error: "Belum lengkap. Tulis alasan, siapa yang menyetujui, dan kapan sisanya turun.",
    };
  }
  return { ok: true };
}
