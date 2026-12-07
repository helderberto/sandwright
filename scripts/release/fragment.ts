import { SECTIONS } from './constants.ts';
import type { Fragment } from './types.ts';

export function fragmentOf({ name, text }: { name: string; text: string }): Fragment {
  const section = SECTIONS.find((candidate) => name.endsWith(`-${candidate.toLowerCase()}.md`));
  if (!section) {
    throw new Error(`changes/${name} must be named <issue or branch>-<section>.md`);
  }
  const entry = text.trim();
  return { section, text: entry.startsWith('- ') ? entry : `- ${entry}` };
}
