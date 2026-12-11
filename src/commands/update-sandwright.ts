export interface Call {
  readonly command: string;
  readonly args: readonly string[];
}

export type UpdateResult =
  | { readonly status: 'updated' | 'current'; readonly version: string }
  | { readonly status: 'refused'; readonly reason: string };

const git = (...args: readonly string[]): Call => ({ command: 'git', args });
const pnpm = (...args: readonly string[]): Call => ({ command: 'pnpm', args });

// Updates the clone sandwright runs from: main only, and never over local changes.
export const updateSandwright = async ({
  run,
  version,
}: {
  readonly run: (call: Call) => Promise<string>;
  readonly version: () => Promise<string>;
}): Promise<UpdateResult> => {
  if ((await run(git('status', '--porcelain'))).trim() !== '') {
    return { status: 'refused', reason: 'it has local changes' };
  }
  const branch = (await run(git('rev-parse', '--abbrev-ref', 'HEAD'))).trim();
  if (branch !== 'main') {
    return { status: 'refused', reason: `it is on ${branch}, not main` };
  }
  const before = (await run(git('rev-parse', 'HEAD'))).trim();
  await run(git('pull', '--ff-only'));
  const after = (await run(git('rev-parse', 'HEAD'))).trim();
  if (after === before) {
    return { status: 'current', version: await version() };
  }
  await run(pnpm('install', '--frozen-lockfile'));
  await run(pnpm('dashboard:build'));
  return { status: 'updated', version: await version() };
};
