import { resolve } from "node:path";

export interface RunPlan {
  briefs: string[];
  repo: string;
  parallel: number;
  budgetMs: number;
  maxIterations: number;
  model: string;
}

const UNITS: Record<string, number> = { h: 60 * 60 * 1000, m: 60 * 1000, s: 1000 };

export const parseDuration = (text: string) => {
  const match = text.match(/^(\d+)([hms])$/);
  if (!match) {
    throw new Error(`Invalid duration "${text}": use a number with h, m or s, like 2h`);
  }
  return Number(match[1]) * UNITS[match[2]!]!;
};

const positiveInt = (flag: string, value: string) => {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) {
    throw new Error(`${flag} needs a whole number of 1 or more, got "${value}"`);
  }
  return n;
};

export const parseRunArgs = ({ argv, cwd }: { argv: string[]; cwd: string }): RunPlan => {
  const plan: RunPlan = {
    briefs: [],
    repo: cwd,
    parallel: 2,
    budgetMs: parseDuration("1h"),
    maxIterations: 10,
    model: "claude-opus-5-5",
  };
  const rest = [...argv];
  while (rest.length > 0) {
    const arg = rest.shift()!;
    const value = () => {
      const next = rest.shift();
      if (next === undefined) {
        throw new Error(`${arg} needs a value`);
      }
      return next;
    };
    if (arg === "--repo") {
      plan.repo = resolve(cwd, value());
    } else if (arg === "--parallel") {
      plan.parallel = positiveInt(arg, value());
    } else if (arg === "--budget") {
      plan.budgetMs = parseDuration(value());
    } else if (arg === "--iterations") {
      plan.maxIterations = positiveInt(arg, value());
    } else if (arg === "--model") {
      plan.model = value();
    } else if (arg.startsWith("--")) {
      throw new Error(`Unknown flag ${arg}`);
    } else {
      plan.briefs.push(resolve(cwd, arg));
    }
  }
  if (plan.briefs.length === 0) {
    throw new Error("Give at least one brief file");
  }
  return plan;
};
