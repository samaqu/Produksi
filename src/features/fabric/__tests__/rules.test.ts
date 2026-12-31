import { expect, it } from "vitest";
import { estimateShirts, fabricMovementSchema } from "../rules";

it("perkiraan baju sama dengan sheet", () => {
  expect(estimateShirts(531.8)).toBe(171);
  expect(estimateShirts(31)).toBe(10);
  expect(estimateShirts(37.2)).toBe(12);
  expect(estimateShirts(-5)).toBe(0);
});

it("menolak yard nol dan roll pecahan", () => {
  const input = { kind: "in", colorId: "308f7dff-d276-47b2-a66e-d39999c15531", date: "2026-12-30", yards: 10, rolls: 1 };
  expect(fabricMovementSchema.safeParse(input).success).toBe(true);
  expect(fabricMovementSchema.safeParse({ ...input, yards: 0 }).success).toBe(false);
  expect(fabricMovementSchema.safeParse({ ...input, rolls: 0.5 }).success).toBe(false);
});
