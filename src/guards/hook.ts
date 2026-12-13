import { readFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { text } from 'node:stream/consumers';
import { checkGuard, PROJECT_FILE, SUPPRESSIONS_FILE } from '#/shared';
import { guardTool } from './guard-tool.ts';
import type { HookInput } from './types.ts';

// Claude Code takes exit 2 as a refusal, and hands stderr to the agent as the reason.
const REFUSED_EXIT_CODE = 2;

const readJson = (path: string) =>
  readFile(path, 'utf8')
    .then((content) => JSON.parse(content) as unknown)
    .catch(() => undefined);

// The suppressions file as it is now, so a write that only tightens it can pass.
const readText = (path: string) => readFile(path, 'utf8').catch(() => undefined);

const input = JSON.parse(await text(process.stdin)) as HookInput;
const { paths } = checkGuard({
  config: await readJson(join(input.cwd, PROJECT_FILE)),
  manifest: await readJson(join(input.cwd, 'package.json')),
});
const target = input.tool_input.file_path;
const current =
  target !== undefined && basename(target) === SUPPRESSIONS_FILE
    ? await readText(resolve(input.cwd, target))
    : undefined;
const reason = guardTool(input, { checkPaths: paths, current });
if (reason !== null) {
  process.stderr.write(`${reason}\n`);
  process.exitCode = REFUSED_EXIT_CODE;
}
