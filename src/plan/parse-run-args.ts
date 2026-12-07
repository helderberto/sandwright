import { resolve } from 'node:path';
import { DURATION_UNITS } from './constants.ts';
import {
  BRANCH_PREFIX,
  isSandwrightBranch,
  SANDBOXES,
  type CliArgs,
  type SandboxKind,
} from '#/shared';

interface FlagInput {
  readonly args: CliArgs;
  readonly value: string;
  readonly cwd: string;
}

export const parseDuration = (text: string) => {
  const match = text.match(/^(\d+)([hms])$/);
  if (!match) {
    throw new Error(`Invalid duration "${text}": use a number with h, m or s, like 2h`);
  }
  return Number(match[1]) * DURATION_UNITS[match[2] as keyof typeof DURATION_UNITS];
};

export const parseBudget = (text: string) => (text === 'none' ? null : parseDuration(text));

const isSandbox = (value: unknown): value is SandboxKind =>
  SANDBOXES.some((sandbox) => sandbox === value);

export const parseSandbox = ({ label, value }: { label: string; value: unknown }): SandboxKind => {
  if (!isSandbox(value)) {
    throw new Error(`${label} must be one of ${SANDBOXES.join(', ')}`);
  }
  return value;
};

const parsePositiveInt = ({ label, value }: { label: string; value: string }) => {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) {
    throw new Error(`${label} needs a whole number of 1 or more, got "${value}"`);
  }
  return n;
};

const withOverride = ({
  args,
  override,
}: {
  args: CliArgs;
  override: CliArgs['overrides'];
}): CliArgs => ({
  ...args,
  overrides: { ...args.overrides, ...override },
});

const parseBranch = (value: string) => {
  if (!isSandwrightBranch(value)) {
    throw new Error(
      `Invalid branch "${value}": --branch takes a branch sandwright made, under ${BRANCH_PREFIX}`,
    );
  }
  return value;
};

const FLAGS = {
  '--repo': ({ args, value, cwd }: FlagInput) => ({ ...args, repo: resolve(cwd, value) }),
  '--parallel': ({ args, value }: FlagInput) =>
    withOverride({
      args,
      override: { parallel: parsePositiveInt({ label: '--parallel', value }) },
    }),
  '--budget': ({ args, value }: FlagInput) =>
    withOverride({ args, override: { budgetMs: parseBudget(value) } }),
  '--sandbox': ({ args, value }: FlagInput) =>
    withOverride({ args, override: { sandbox: parseSandbox({ label: '--sandbox', value }) } }),
  '--iterations': ({ args, value }: FlagInput) =>
    withOverride({
      args,
      override: { maxIterations: parsePositiveInt({ label: '--iterations', value }) },
    }),
  '--model': ({ args, value }: FlagInput) => withOverride({ args, override: { model: value } }),
  // Keeps working on an existing branch: sandwright continue passes it.
  '--branch': ({ args, value }: FlagInput) => ({ ...args, branch: parseBranch(value) }),
  '--poll': ({ args, value }: FlagInput) => ({ ...args, pollMs: parseDuration(value) }),
  '--daily-budget': ({ args, value }: FlagInput) => ({
    ...args,
    dailyBudgetMs: parseDuration(value),
  }),
} as const;

const checkWatch = (args: CliArgs) => {
  if (args.watch && args.issues?.length !== 0) {
    throw new Error('--watch needs --issues, without numbers');
  }
  if (!args.watch && args.pollMs !== null) {
    throw new Error('--poll needs --watch');
  }
  if (!args.watch && args.dailyBudgetMs !== null) {
    throw new Error('--daily-budget needs --watch');
  }
};

// Flags that take no value.
const SWITCHES = {
  '--triage': { triage: true },
  '--adopt-any': { adoptAny: true },
  '--ignore-blockers': { ignoreBlockers: true },
  '--no-keep-awake': { keepAwake: false },
  '--watch': { watch: true },
} as const satisfies Record<string, Partial<CliArgs>>;

const isSwitch = (arg: string): arg is keyof typeof SWITCHES => Object.hasOwn(SWITCHES, arg);

const isFlag = (arg: string): arg is keyof typeof FLAGS => Object.hasOwn(FLAGS, arg);

const leadingNumbers = (tokens: readonly string[]) => {
  const end = tokens.findIndex((token) => !/^\d+$/.test(token));
  const count = end === -1 ? tokens.length : end;
  return { numbers: tokens.slice(0, count).map(Number), rest: tokens.slice(count) };
};

const parseTokens = ({
  tokens,
  args,
  cwd,
}: {
  tokens: readonly string[];
  args: CliArgs;
  cwd: string;
}): CliArgs => {
  const [arg, ...rest] = tokens;
  if (arg === undefined) {
    return args;
  }
  if (!arg.startsWith('--')) {
    return parseTokens({
      tokens: rest,
      args: { ...args, briefs: [...args.briefs, resolve(cwd, arg)] },
      cwd,
    });
  }
  if (isSwitch(arg)) {
    return parseTokens({ tokens: rest, args: { ...args, ...SWITCHES[arg] }, cwd });
  }
  if (arg === '--merge' || arg === '--no-merge') {
    return parseTokens({
      tokens: rest,
      args: withOverride({ args, override: { merge: arg === '--merge' } }),
      cwd,
    });
  }
  if (arg === '--review' || arg === '--no-review') {
    return parseTokens({
      tokens: rest,
      args: withOverride({ args, override: { review: arg === '--review' } }),
      cwd,
    });
  }
  if (arg === '--issues') {
    const { numbers, rest: after } = leadingNumbers(rest);
    return parseTokens({ tokens: after, args: { ...args, issues: numbers }, cwd });
  }
  if (arg === '--pr') {
    const { numbers, rest: after } = leadingNumbers(rest);
    if (numbers.length === 0) {
      throw new Error('--pr needs a number');
    }
    return parseTokens({ tokens: after, args: { ...args, pulls: numbers }, cwd });
  }
  if (!isFlag(arg)) {
    throw new Error(`Unknown flag ${arg}`);
  }
  const [value, ...after] = rest;
  if (value === undefined) {
    throw new Error(`${arg} needs a value`);
  }
  return parseTokens({ tokens: after, args: FLAGS[arg]({ args, value, cwd }), cwd });
};

export const parseRunArgs = ({ argv, cwd }: { argv: readonly string[]; cwd: string }): CliArgs => {
  const args = parseTokens({
    tokens: argv,
    args: {
      briefs: [],
      repo: cwd,
      overrides: {},
      issues: null,
      keepAwake: null,
      branch: null,
      watch: false,
      pollMs: null,
      dailyBudgetMs: null,
      triage: false,
      pulls: null,
      adoptAny: false,
      ignoreBlockers: false,
    },
    cwd,
  });
  checkWatch(args);
  if (args.briefs.length > 0 && args.issues !== null) {
    throw new Error('Pass brief files or --issues, not both');
  }
  if (args.triage && args.issues?.length !== 0) {
    throw new Error('--triage needs --issues, with no issue numbers');
  }
  if (
    args.pulls !== null &&
    (args.briefs.length > 0 || args.issues !== null || args.branch !== null)
  ) {
    throw new Error('Pass --pr alone, without briefs, --issues or --branch');
  }
  const tasks = args.issues === null ? args.briefs.length : args.issues.length;
  if (args.branch !== null && tasks !== 1) {
    throw new Error('--branch needs exactly one brief or one issue');
  }
  return args;
};
