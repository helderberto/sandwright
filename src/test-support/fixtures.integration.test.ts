import { readdir, stat } from "node:fs/promises";
import { it } from "./fixtures.js";

const seen: string[] = [];

describe("tempDir fixture", () => {
  it("gives each test a fresh, empty folder", async ({ tempDir }) => {
    seen.push(tempDir);
    expect(await readdir(tempDir)).toEqual([]);
  });

  it("removes the folder after the test", async ({ tempDir }) => {
    expect(tempDir).not.toBe(seen[0]);
    await expect(stat(seen[0] ?? "")).rejects.toThrow();
  });
});
