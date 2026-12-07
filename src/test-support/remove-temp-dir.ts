import { rm } from 'node:fs/promises';

// macOS fails with ENOTEMPTY when a file lands mid-removal. Node retries that error itself.
export const removeTempDir = async ({ dir, testName }: { dir: string; testName: string }) => {
  try {
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  } catch (error) {
    throw new Error(
      `"${testName}" left work writing to ${dir}. Stop or await every waiter and timer it starts. ${(error as Error).message}`,
      { cause: error },
    );
  }
};
