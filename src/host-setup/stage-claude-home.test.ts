import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { stageClaudeHome } from "./stage-claude-home.js";

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "sandwright-"));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("stageClaudeHome", () => {
  it("copies AGENTS.md, CLAUDE.md and rules into the target", async () => {
    const home = join(dir, "home");
    await mkdir(join(home, ".claude", "rules"), { recursive: true });
    await writeFile(join(home, "AGENTS.md"), "agents");
    await writeFile(join(home, ".claude", "CLAUDE.md"), "@../AGENTS.md");
    await writeFile(join(home, ".claude", "rules", "code.md"), "rule");
    await writeFile(join(home, ".claude", "secrets.json"), "nope");
    const target = join(dir, "stage");

    await stageClaudeHome({ home, target });

    expect(await readFile(join(target, "AGENTS.md"), "utf8")).toBe("agents");
    expect(await readFile(join(target, ".claude", "CLAUDE.md"), "utf8")).toBe("@../AGENTS.md");
    expect(await readFile(join(target, ".claude", "rules", "code.md"), "utf8")).toBe("rule");
    await expect(readFile(join(target, ".claude", "secrets.json"))).rejects.toThrow();
  });

  it("skips files the home does not have", async () => {
    const home = join(dir, "empty-home");
    await mkdir(home);

    await expect(stageClaudeHome({ home, target: join(dir, "stage") })).resolves.toBeUndefined();
  });

  it("replaces a previous stage, so deleted rules disappear", async () => {
    const home = join(dir, "home");
    await mkdir(join(home, ".claude", "rules"), { recursive: true });
    const target = join(dir, "stage");
    await mkdir(join(target, ".claude", "rules"), { recursive: true });
    await writeFile(join(target, ".claude", "rules", "old.md"), "old");

    await stageClaudeHome({ home, target });

    await expect(readFile(join(target, ".claude", "rules", "old.md"))).rejects.toThrow();
  });
});
