import { z } from "zod";

/** Rata-rata pemakaian kain untuk satu thobe, dari Rekap Stok Kain. */
export const YARDS_PER_SHIRT = 3.1;

export function estimateShirts(yards: number): number {
  // Dibulatkan ke sen dulu supaya 31 / 3,1 tidak jatuh ke 9 karena pecahan biner.
  return Math.max(0, Math.floor(Math.round((yards / YARDS_PER_SHIRT) * 100) / 100));
}

export const fabricMovementSchema = z.object({
  kind: z.enum(["in", "out"]),
  colorId: z.string().uuid("Warna wajib dipilih"),
  date: z.iso.date("Tanggal tidak valid"),
  yards: z.coerce.number("Yard harus angka").positive("Yard harus lebih dari 0").max(100_000),
  rolls: z.coerce.number("Roll harus angka").int("Roll harus angka bulat").min(0).max(1_000),
  note: z.string().trim().max(200).optional(),
});
