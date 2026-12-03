import { BUMPS, SECTION_BUMPS } from "./constants.ts";
import type { Bump } from "./types.ts";

function isSection(name: string): name is keyof typeof SECTION_BUMPS {
  return Object.hasOwn(SECTION_BUMPS, name);
}

export function bumpOf(sections: readonly string[]): Bump | null {
  const bumps = sections.filter(isSection).map((name) => SECTION_BUMPS[name]);
  return BUMPS.find((bump) => bumps.includes(bump)) ?? null;
}

export function bumpVersion({ current, bump }: { current: string; bump: Bump }): string {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(current);
  if (!match) {
    throw new Error(`${current} is not a x.y.z version`);
  }
  const [major, minor, patch] = match.slice(1).map(Number);
  if (bump === "major" && major > 0) {
    return `${major + 1}.0.0`;
  }
  if (bump === "patch") {
    return `${major}.${minor}.${patch + 1}`;
  }
  return `${major}.${minor + 1}.0`;
}
