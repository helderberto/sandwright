import { oversizedChunks } from './oversized-chunks.ts';

// A phone loads the first screen over the LAN, so its chunks stay small.
const LIMIT = 400_000;

const oversized = await oversizedChunks({ dist: 'web/dist', limit: LIMIT });

if (oversized.length > 0) {
  oversized.forEach(({ file, size }) => {
    console.error(`${file} is ${size} bytes, over the ${LIMIT}-byte chunk budget.`);
  });
  process.exitCode = 1;
}
