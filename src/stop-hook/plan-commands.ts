// A check that runs the project's test script, such as `npm test` or `pnpm run test`.
const TEST_CHECK = /^(npm|pnpm|yarn|bun)( run)? test$/;

const RELATED_MODES = [
  [/^vitest(\s|$)/, 'node_modules/.bin/vitest related --run --passWithNoTests'],
  [/^jest(\s|$)/, 'node_modules/.bin/jest --findRelatedTests --passWithNoTests'],
] as const;

const quote = (text: string) => `'${text.replaceAll("'", `'\\''`)}'`;

const relatedCommand = ({
  testScript,
  files,
}: {
  testScript: string | undefined;
  files: readonly string[];
}) => {
  const mode = RELATED_MODES.find(([pattern]) => pattern.test(testScript ?? ''));
  return mode === undefined ? null : [mode[1], ...files.map(quote)].join(' ');
};

// The test checks first, narrowed to the changed files when the runner can, then the rest in order.
export const planCommands = ({
  checks,
  testScript,
  files,
}: {
  checks: readonly string[];
  testScript: string | undefined;
  files: readonly string[];
}): readonly string[] => {
  const tests = checks.filter((check) => TEST_CHECK.test(check));
  const rest = checks.filter((check) => !TEST_CHECK.test(check));
  const related = relatedCommand({ testScript, files });
  return [...tests.map((check) => related ?? check), ...rest];
};
