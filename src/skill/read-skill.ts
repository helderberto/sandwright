import { readFile } from 'node:fs/promises';
import { parseSkill } from './parse-skill.ts';

const SKILL_FILE = new URL('../../skills/sandwright/SKILL.md', import.meta.url);

export const readSkill = async () => parseSkill(await readFile(SKILL_FILE, 'utf8'));
