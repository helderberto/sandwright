import { readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import type { Chunk } from './types.ts';

export const oversizedChunks = async ({
  dist,
  limit,
}: {
  readonly dist: string;
  readonly limit: number;
}): Promise<readonly Chunk[]> => {
  const assets = join(dist, 'assets');
  const files = (await readdir(assets)).filter((file) => file.endsWith('.js'));
  const chunks = await Promise.all(
    files.map(async (file) => ({ file, size: (await stat(join(assets, file))).size })),
  );
  return chunks.filter((chunk) => chunk.size > limit);
};
