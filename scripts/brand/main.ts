import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODES, OUT_DIR } from './constants.ts';
import { buildIco } from './ico.ts';
import { icoEntries, rasterJobs, textJobs } from './plan.ts';
import { renderAll } from './render.ts';

const write = async ({ file, data }: { file: string; data: string | Buffer }) => {
  const target = fileURLToPath(new URL(file, OUT_DIR));
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, data);
};

const pngs = await renderAll(rasterJobs());
await Promise.all(pngs.map(({ file, png }) => write({ file, data: png })));
await Promise.all(textJobs().map(({ file, content }) => write({ file, data: content })));

await Promise.all(
  MODES.map(async (mode) => {
    const { ico, images: sources } = icoEntries(mode);
    const images = sources.map(({ size, file }) => ({
      size,
      png: pngs.find((entry) => entry.file === file)?.png ?? Buffer.alloc(0),
    }));
    await write({ file: ico, data: buildIco(images) });
  }),
);

process.stdout.write(`${pngs.length} PNGs, ${textJobs().length} SVGs and 2 ICOs in docs/assets\n`);
