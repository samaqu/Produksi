import { expect, it } from "vitest";
import { MAX_PHOTO_BYTES } from "../limits";
import { photoUploadSchema } from "../schema";

it("menerima foto tepat di batas dan menolak yang lebih besar", () => {
  const photo = { prefix: "colors", type: "image/jpeg" };
  expect(photoUploadSchema.safeParse({ ...photo, size: MAX_PHOTO_BYTES }).success).toBe(true);
  expect(photoUploadSchema.safeParse({ ...photo, size: MAX_PHOTO_BYTES + 1 }).success).toBe(false);
});
