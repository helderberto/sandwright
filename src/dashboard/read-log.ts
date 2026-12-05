import { open } from 'node:fs/promises';
import { LOG_TAIL_BYTES } from './constants.ts';

// The end of a log, read without loading a large file whole. A missing log reads as empty.
export const readLogTail = async ({
  path,
  maxBytes = LOG_TAIL_BYTES,
}: {
  path: string;
  maxBytes?: number;
}): Promise<{ readonly text: string; readonly partial: boolean }> => {
  const file = await open(path, 'r').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') {
      return null;
    }
    throw error;
  });
  if (file === null) {
    return { text: '', partial: false };
  }
  try {
    const { size } = await file.stat();
    const length = Math.min(size, maxBytes);
    const buffer = Buffer.alloc(length);
    await file.read({ buffer, position: size - length, length });
    return { text: buffer.toString('utf8'), partial: length < size };
  } finally {
    await file.close();
  }
};
