import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { excludeSandcastleDir } from "./exclude-sandcastle-dir.js";

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "sandwright-"));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("excludeSandcastleDir", () => {
  const initRepo = async () => {
    const repo = join(dir, "repo");
    await mkdir(repo);
    execFileSync("git", ["init", "-q", repo]);
    return repo;
  };

  it("adds .sandcastle/ to the repo's local exclude file once", async () => {
    const repo = await initRepo();

    await excludeSandcastleDir(repo);
    await excludeSandcastleDir(repo);

    const exclude = await readFile(join(repo, ".git", "info", "exclude"), "utf8");
    expect(exclude.match(/^\.sandcastle\/$/gm)).toHaveLength(1);
  });
});
