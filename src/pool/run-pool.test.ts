import { describe, expect, it } from "vitest";
import { runPool } from "./run-pool.js";

describe("runPool", () => {
  it("never runs more than the limit at once and keeps input order", async () => {
    let active = 0;
    let peak = 0;
    const worker = async (n: number) => {
      active += 1;
      peak = Math.max(peak, active);
      await new Promise((resolve) => setTimeout(resolve, 5 - n));
      active -= 1;
      return n * 10;
    };

    const results = await runPool({ items: [1, 2, 3, 4], limit: 2 }, worker);

    expect(peak).toBe(2);
    expect(results).toEqual([10, 20, 30, 40]);
  });

  it("keeps going when one worker throws", async () => {
    const worker = async (n: number) => {
      if (n === 1) {
        throw new Error("boom");
      }
      return n;
    };

    await expect(runPool({ items: [1, 2], limit: 1 }, worker)).resolves.toEqual([
      expect.objectContaining({ message: "boom" }),
      2,
    ]);
  });
});
