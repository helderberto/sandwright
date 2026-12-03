import { describe, expect, it } from "vitest";
import { parseDuration, parseRunArgs } from "./parse-run-args.js";

describe("parseDuration", () => {
  it("reads hours, minutes and seconds", () => {
    expect(parseDuration("2h")).toBe(2 * 60 * 60 * 1000);
    expect(parseDuration("30m")).toBe(30 * 60 * 1000);
    expect(parseDuration("90s")).toBe(90 * 1000);
  });

  it("rejects anything else", () => {
    expect(() => parseDuration("2 hours")).toThrow("Invalid duration");
  });
});

describe("parseRunArgs", () => {
  it("applies defaults with briefs resolved against the working directory", () => {
    expect(parseRunArgs({ argv: ["a.md", "b.md"], cwd: "/work/repo" })).toEqual({
      briefs: ["/work/repo/a.md", "/work/repo/b.md"],
      repo: "/work/repo",
      parallel: 2,
      budgetMs: 60 * 60 * 1000,
      maxIterations: 10,
      model: "claude-opus-5-5",
    });
  });

  it("reads every flag", () => {
    const plan = parseRunArgs({
      argv: ["--repo", "../other", "--parallel", "3", "--budget", "2h", "--iterations", "4", "--model", "claude-sonnet-5-5", "x.md"],
      cwd: "/work/repo",
    });

    expect(plan).toEqual({
      briefs: ["/work/repo/x.md"],
      repo: "/work/other",
      parallel: 3,
      budgetMs: 2 * 60 * 60 * 1000,
      maxIterations: 4,
      model: "claude-sonnet-5-5",
    });
  });

  it("requires at least one brief", () => {
    expect(() => parseRunArgs({ argv: [], cwd: "/w" })).toThrow("at least one brief");
  });

  it("rejects a non-positive count", () => {
    expect(() => parseRunArgs({ argv: ["--parallel", "0", "a.md"], cwd: "/w" })).toThrow("--parallel");
  });
});
