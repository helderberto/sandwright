export interface InitArgs {
  readonly yes: boolean;
  readonly dryRun: boolean;
}

const USAGE = 'Usage: sandwright init [--yes] [--dry-run]';

export const parseInitArgs = (argv: readonly string[]): InitArgs =>
  argv.reduce<InitArgs>(
    (parsed, flag) => {
      if (flag === '--yes') {
        return { ...parsed, yes: true };
      }
      if (flag === '--dry-run') {
        return { ...parsed, dryRun: true };
      }
      throw new Error(`Unknown init option: ${flag}. ${USAGE}`);
    },
    { yes: false, dryRun: false },
  );
