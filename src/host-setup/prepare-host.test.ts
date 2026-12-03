import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { prepareHost } from "./prepare-host.js";

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "sandwright-"));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("prepareHost", () => {
  it("excludes .sandcastle/ in the repo, stages the Claude home and creates the logs dir", async () => {
    const repo = join(dir, "repo");
    const home = join(dir, "home");
    await mkdir(repo);
    await mkdir(home);
    execFileSync("git", ["init", "-q", repo]);
    await writeFile(join(home, "AGENTS.md"), "agents");
    const setup = { home, repo, claudeHome: join(dir, "stage"), logsDir: join(dir, "logs") };

    await prepareHost(setup);

    expect(await readFile(join(repo, ".git", "info", "exclude"), "utf8")).toContain(".sandcastle/");
    expect(await readFile(join(setup.claudeHome, "AGENTS.md"), "utf8")).toBe("agents");
    expect((await stat(setup.logsDir)).isDirectory()).toBe(true);
  });
});
