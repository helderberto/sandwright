import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { compactNote } from './compact-note.ts';
import { sessionContext } from './session-context.ts';
import type { SessionConfig, SessionInput } from './types.ts';

// Claude Code runs this in the sandbox on SessionStart and PreCompact, from the project's folder.
// It always exits 0: neither event is sandwright's to block.
const config = JSON.parse(
  Buffer.from(process.argv[2] ?? '', 'base64').toString('utf8'),
) as SessionConfig;
const input = JSON.parse(readFileSync(0, 'utf8') || '{}') as SessionInput;

const git = (args: readonly string[]) => spawnSync('git', args, { encoding: 'utf8' }).stdout ?? '';
const note = existsSync(config.note) ? readFileSync(config.note, 'utf8') : '';

if (input.hook_event_name === 'SessionStart') {
  process.stdout.write(
    sessionContext({ sections: config.sections, note: { path: config.note, text: note } }),
  );
}

if (input.hook_event_name === 'PreCompact') {
  mkdirSync(dirname(config.note), { recursive: true });
  writeFileSync(
    config.note,
    compactNote({
      note,
      log: git(['log', '--oneline', `${config.base}..HEAD`]),
      status: git(['status', '--short']),
    }),
  );
}
