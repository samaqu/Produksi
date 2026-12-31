import { z } from "zod";
import { MAX_PHOTO_BYTES, PHOTO_TOO_LARGE } from "./limits";

export const photoPrefixSchema = z.enum(["colors", "receipts"]);

export const photoUploadSchema = z.object({
  prefix: photoPrefixSchema,
  size: z
    .number()
    .positive("Foto tidak boleh kosong")
    .max(MAX_PHOTO_BYTES, PHOTO_TOO_LARGE),
  type: z.enum(["image/jpeg", "image/png", "image/webp", "image/heic"], {
    message: "Format foto harus JPG, PNG, WEBP, atau HEIC",
  }),
});

export type PhotoUploadInput = z.infer<typeof photoUploadSchema>;
