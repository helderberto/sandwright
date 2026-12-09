import type { MainCheck } from '#/shared';

interface Failure {
  readonly command: string;
  readonly output: string;
}

interface Tools {
  // Runs the project's checks on the new main. Null when they pass.
  readonly check: () => Promise<Failure | null>;
  // Opens and merges a pull request that reverts the merge. Resolves to its url.
  readonly revert: () => Promise<string>;
  readonly reopen: (input: { failure: Failure; revert: string }) => Promise<void>;
}

const settle = <T>(work: Promise<T>) =>
  work.then(
    (value) => value,
    (error: unknown) => (error instanceof Error ? error : new Error(String(error))),
  );

// Checks main after a merge. A merge of ours that turned a green main red is reverted and its
// issue reopened. A person's merge, or a main that was red already, is only reported.
export const keepMainGreen = async (
  { by, wasGreen }: { by: 'sandwright' | 'person'; wasGreen: boolean },
  { check, revert, reopen }: Tools,
): Promise<MainCheck> => {
  const failed = await check();
  if (failed === null) {
    return { passed: true };
  }
  if (by === 'person') {
    return { passed: false, failed, held: 'person' };
  }
  if (!wasGreen) {
    return { passed: false, failed, held: 'red' };
  }
  const reverted = await settle(revert());
  if (reverted instanceof Error) {
    return { passed: false, failed, revert: reverted };
  }
  await reopen({ failure: failed, revert: reverted });
  return { passed: false, failed, revert: reverted };
};
