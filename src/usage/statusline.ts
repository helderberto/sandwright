import { planUsageFrom } from './plan-usage.ts';
import type { PlanUsage } from './types.ts';

const THEN = '--then';

const parseInput = (stdin: string): unknown => {
  try {
    return JSON.parse(stdin);
  } catch {
    return null;
  }
};

const thenCommand = (argv: readonly string[]): string | null => {
  const index = argv.indexOf(THEN);
  if (index === -1) {
    return null;
  }
  const command = argv[index + 1];
  if (command === undefined || command === '') {
    throw new Error(`${THEN} needs a command, such as ${THEN} "$HOME/.claude/statusline.sh"`);
  }
  return command;
};

export const usageLine = (usage: PlanUsage | null): string => {
  const parts = [
    usage?.fiveHour == null ? null : `5h ${Math.round(usage.fiveHour.usedPercentage)}%`,
    usage?.sevenDay == null ? null : `week ${Math.round(usage.sevenDay.usedPercentage)}%`,
  ].filter((part) => part !== null);
  return parts.length === 0 ? 'no plan usage yet' : parts.join(' · ');
};

// Records the plan usage Claude Code gives its status line, then prints the line to show.
// A failed write never costs the user their status line.
export const statusline = async ({
  argv,
  stdin,
  now,
  writeUsage,
  runThen,
}: {
  argv: readonly string[];
  stdin: string;
  now: Date;
  writeUsage: (usage: PlanUsage) => Promise<void>;
  runThen: (input: { command: string; stdin: string }) => Promise<string>;
}): Promise<string> => {
  const command = thenCommand(argv);
  const usage = planUsageFrom({ input: parseInput(stdin), now });
  if (usage !== null) {
    await writeUsage(usage).catch(() => undefined);
  }
  return command === null ? usageLine(usage) : runThen({ command, stdin });
};
