import { cp } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GUARD_DIR } from './constants.ts';

const PACKAGE_ROOT = fileURLToPath(new URL('../..', import.meta.url));

// The hook resolves #/ imports through package.json, so it travels with the modules it imports.
const HOOK_ENTRIES = ['package.json', 'src/guards', 'src/shared'] as const;

const isSource = (path: string) => !path.endsWith('.test.ts');

// Staged in the Claude home, which the sandbox mounts read-only, so the agent can't edit its own guard.
export const stageGuardHook = async (claudeHome: string) => {
  for (const entry of HOOK_ENTRIES) {
    await cp(join(PACKAGE_ROOT, entry), join(claudeHome, GUARD_DIR, entry), {
      recursive: true,
      filter: isSource,
    });
  }
};
