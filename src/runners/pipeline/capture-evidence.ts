import { readdir, readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import {
  errorMessage,
  findSecret,
  type EvidenceConfig,
  type EvidenceImage,
  type EvidenceTheme,
} from '#/shared';
import { quote, type Shell } from './tests-on-base.ts';

const EVIDENCE_ROOT = '.sandwright/evidence';

const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];

interface Combo {
  readonly theme: EvidenceTheme;
  readonly width: number;
}

const commandFor = ({ command, dir, combo }: { command: string; dir: string; combo: Combo }) =>
  [
    `mkdir -p ${quote(dir)} &&`,
    `env SANDWRIGHT_EVIDENCE_DIR=${quote(dir)}`,
    `SANDWRIGHT_EVIDENCE_WIDTH=${combo.width}`,
    `SANDWRIGHT_EVIDENCE_THEME=${combo.theme}`,
    `sh -c ${quote(command)}`,
  ].join(' ');

// Bytes read as latin1, so a token left in an image's metadata or text still matches.
const readableText = (bytes: Buffer) => bytes.toString('latin1');

const imagesOf = async ({
  worktree,
  dir,
  combo,
  secrets,
  log,
}: {
  worktree: string;
  dir: string;
  combo: Combo;
  secrets: readonly string[];
  log: (text: string) => Promise<void>;
}) => {
  const files = (await readdir(join(worktree, dir)))
    .filter((file) => IMAGE_EXTENSIONS.includes(extname(file).toLowerCase()))
    .toSorted();
  return (
    await Promise.all(
      files.map(async (file): Promise<EvidenceImage | null> => {
        const path = join(worktree, dir, file);
        const name = `${combo.theme}-${combo.width}-${file}`;
        const text = `${file}\n${readableText(await readFile(path))}`;
        if (findSecret({ text, secrets })) {
          await log(`sandwright: evidence ${name} looks like a secret: not uploaded\n`);
          return null;
        }
        return { name, path };
      }),
    )
  ).filter((image) => image !== null);
};

// Runs the project's evidence command in the sandbox for each theme and width, then reads the
// images it left in the run's worktree. A failing command warns and costs only its own images.
export const captureEvidence = async ({
  evidence,
  worktree,
  secrets,
  exec,
  log,
}: {
  evidence: EvidenceConfig;
  worktree: string;
  secrets: readonly string[];
  exec: Shell;
  log: (text: string) => Promise<void>;
}): Promise<readonly EvidenceImage[]> => {
  const combos = evidence.themes.flatMap((theme) =>
    evidence.widths.map((width): Combo => ({ theme, width })),
  );
  return combos.reduce<Promise<readonly EvidenceImage[]>>(async (done, combo) => {
    const images = await done;
    const dir = `${EVIDENCE_ROOT}/${combo.theme}-${combo.width}`;
    await log(`\nsandwright: evidence: ${evidence.command} (${combo.theme}, ${combo.width}px)\n`);
    try {
      const result = await exec(commandFor({ command: evidence.command, dir, combo }));
      await log(`${result.stdout}${result.stderr}\nsandwright: exit ${result.exitCode}\n`);
      if (result.exitCode !== 0) {
        await log(`sandwright: evidence failed (${combo.theme}, ${combo.width}px): no images\n`);
        return images;
      }
      return [...images, ...(await imagesOf({ worktree, dir, combo, secrets, log }))];
    } catch (error) {
      await log(`sandwright: evidence failed: ${errorMessage(error)}\n`);
      return images;
    }
  }, Promise.resolve([]));
};
