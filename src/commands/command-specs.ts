import type { CompletionCommand } from '#/completion';

// One command's help and completion. Hidden aliases, such as status --once, stay out of flags.
export interface CommandSpec extends CompletionCommand {
  readonly usage: string;
  readonly example: string;
}

export const COMMAND_SPECS: readonly CommandSpec[] = [
  {
    name: 'init',
    usage: 'sandwright init',
    flags: [],
    runIds: false,
    example: 'sandwright init',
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
      '--model',
      '--sandbox',
      '--no-keep-awake',
      '--merge',
      '--no-merge',
      '--review',
      '--no-review',
      '--triage',
      '--adopt-any',
      '--ignore-blockers',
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
    name: 'doctor',
    usage: 'sandwright doctor [--repo <path>] [--json]',
    flags: ['--repo', '--json'],
    runIds: false,
    example: 'sandwright doctor --json',
  },
  {
    name: 'clean',
    usage: 'sandwright clean [--repo <path>] [--branches] [--force] [--yes]',
    flags: ['--repo', '--branches', '--force', '--yes'],
    runIds: false,
    example: 'sandwright clean --branches --yes',
  },
  {
    name: 'mcp',
    usage: 'sandwright mcp',
    flags: [],
    runIds: false,
    example: 'claude mcp add sandwright -- sandwright mcp',
  },
  {
    name: 'runs',
    usage: 'sandwright runs [<run-id>] [--json] | --next [--json]',
    flags: ['--json', '--next'],
    runIds: true,
    example: 'sandwright runs hpc5m0 --json',
  },
  {
    name: 'status',
    usage: 'sandwright status [--json | --watch]',
    flags: ['--json', '--watch'],
    runIds: false,
    example: 'sandwright status --json',
  },
  {
    name: 'stop',
    usage: 'sandwright stop <run-id> | --batch <batch-id>',
    flags: ['--batch'],
    runIds: true,
    example: 'sandwright stop hpc5m0',
  },
  {
    name: 'retry',
    usage: 'sandwright retry <run-id>',
    flags: [],
    runIds: true,
    example: 'sandwright retry hpc5m0',
  },
  {
    name: 'continue',
    usage: 'sandwright continue <run-id> [--iterations <n>] [--note "<text>"]',
    flags: ['--iterations', '--note'],
    runIds: true,
    example: 'sandwright continue hpc5m0 --note "The fixture is stale"',
  },
  {
    name: 'discard',
    usage: 'sandwright discard <run-id> [--yes]',
    flags: ['--yes'],
    runIds: true,
    example: 'sandwright discard hpc5m0 --yes',
  },
  {
    name: 'resolve',
    usage:
      'sandwright resolve <run-id...> | --batch <batch-id> | --failed-before <time> [--reason "<text>"]',
    flags: ['--batch', '--failed-before', '--reason'],
    runIds: true,
    example: 'sandwright resolve --failed-before 2h --reason "fixed in 0.10.1"',
  },
  {
    name: 'unresolve',
    usage: 'sandwright unresolve <run-id>',
    flags: [],
    runIds: true,
    example: 'sandwright unresolve hpc5m0',
  },
  {
    name: 'resume',
    usage: 'sandwright resume [--yes]',
    flags: ['--yes'],
    runIds: false,
    example: 'sandwright resume --yes',
  },
  {
    name: 'service',
    usage: 'sandwright service install | uninstall',
    flags: ['install', 'uninstall'],
    runIds: false,
    example: 'sandwright service install',
  },
  {
    name: 'statusline',
    usage: 'sandwright statusline [--then "<command>"]',
    flags: ['--then'],
    runIds: false,
    example: 'sandwright statusline --then "$HOME/.claude/statusline.sh"',
  },
  {
    name: 'queue',
    usage:
      'sandwright queue [--repo <path>] | add --issues <n...> | add --pr <n...> | add --continue <run-id> | rm <batch-id> | run',
    flags: ['add', 'rm', 'run', '--issues', '--pr', '--continue', '--repo'],
    runIds: false,
    example: 'sandwright queue add --issues 160 161',
  },
  {
    name: 'completion',
    usage: 'sandwright completion <bash|zsh|fish>',
    flags: ['bash', 'zsh', 'fish'],
    runIds: false,
    example: 'source <(sandwright completion zsh)',
  },
];
