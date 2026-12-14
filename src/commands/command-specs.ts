import type { CompletionCommand } from '#/completion';
import { MORE_SPECS } from './command-specs-more.ts';

// One command's help and completion. Hidden aliases stay out of flags.
export interface CommandSpec extends CompletionCommand {
  readonly usage: string;
  readonly example: string;
}

const FIRST_SPECS: readonly CommandSpec[] = [
  {
    name: 'init',
    usage: 'sandwright init [--yes] [--dry-run]',
    flags: ['--yes', '--dry-run'],
    runIds: false,
    example: 'sandwright init --dry-run',
  },
  {
    name: 'add',
    usage: 'sandwright add <path|url> [--yes] [--dry-run]',
    flags: ['--yes', '--dry-run'],
    runIds: false,
    example: 'sandwright add https://github.com/acme/shop',
  },
  {
    name: 'run',
    usage: 'sandwright run [brief.md...] | --issues [n...] | --pr <n...> [options]',
    flags: [
      '--issues',
      '--pr',
      '--repo',
      '--parallel',
      '--iterations',
      '--context-limit',
      '--budget',
      '--watch',
      '--poll',
      '--daily-budget',
      '--agent',
      '--review-agent',
      '--model',
      '--sandbox',
      '--no-keep-awake',
      '--merge',
      '--no-merge',
      '--review',
      '--no-review',
      '--triage',
      '--adopt-any',
      '--fresh',
      '--ignore-blockers',
      '--skip-preflight',
    ],
    runIds: false,
    example: 'sandwright run --issues 42 43 --budget 1h',
  },
  {
    name: 'triage',
    usage: 'sandwright triage [--repo <path>] [--dry-run] [--json]',
    flags: ['--repo', '--dry-run', '--json'],
    runIds: false,
    example: 'sandwright triage --dry-run --json',
  },
  {
    name: 'dashboard',
    usage:
      'sandwright dashboard [--port <n>] [--lan] [--watch] | pair [--port <n>] | devices [--json] | devices revoke <name|id>',
    flags: ['--port', '--lan', '--watch', '--json'],
    runIds: false,
    example: 'sandwright dashboard --lan',
  },
  {
    name: 'labels',
    usage: 'sandwright labels [--repo <path>] [--dry-run]',
    flags: ['--repo', '--dry-run'],
    runIds: false,
    example: 'sandwright labels --dry-run',
  },
  {
    name: 'config',
    usage: 'sandwright config list | get <key> | set <key> <value> [--project]',
    flags: ['--project'],
    runIds: false,
    example: 'sandwright config set merge.method rebase --project',
  },
  {
    name: 'doctor',
    usage: 'sandwright doctor [--repo <path>] [--json]',
    flags: ['--repo', '--json'],
    runIds: false,
    example: 'sandwright doctor --json',
  },
  {
    name: 'health',
    usage: 'sandwright health [--json]',
    flags: ['--json'],
    runIds: false,
    example: 'sandwright health --json',
  },
];

export const COMMAND_SPECS: readonly CommandSpec[] = [...FIRST_SPECS, ...MORE_SPECS];
