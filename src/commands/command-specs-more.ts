import type { CommandSpec } from './command-specs.ts';

// The later commands, in the order help and completion list them.
export const MORE_SPECS: readonly CommandSpec[] = [
  {
    name: 'clean',
    usage: 'sandwright clean [--repo <path>] [--branches] [--force] [--yes]',
    flags: ['--repo', '--branches', '--force', '--yes'],
    runIds: false,
    example: 'sandwright clean --branches --yes',
  },
  {
    name: 'mcp',
    usage: 'sandwright mcp [--allow-actions]',
    flags: ['--allow-actions'],
    runIds: false,
    example: 'claude mcp add sandwright -- sandwright mcp',
  },
  {
    name: 'runs',
    usage:
      'sandwright runs [<run-id>] [--json] | --next [--json] | --stats [--window 1h|24h|7d|all] [--json]',
    flags: ['--json', '--next', '--stats', '--window'],
    runIds: true,
    example: 'sandwright runs hpc5m0 --json',
  },
  {
    name: 'status',
    usage: 'sandwright status [--once | --json | --watch]',
    flags: ['--once', '--json', '--watch'],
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
    name: 'revert',
    usage: 'sandwright revert <run-id>',
    flags: [],
    runIds: true,
    example: 'sandwright revert hpc5m0',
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
    name: 'watch',
    usage: 'sandwright watch [add <path> | rm <path> | --list]',
    flags: ['add', 'rm', '--list'],
    runIds: false,
    example: 'sandwright watch add ~/code/app',
  },
  {
    name: 'service',
    usage: 'sandwright service install [--lan] | uninstall | status',
    flags: ['install', 'uninstall', 'status', '--lan'],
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
    name: 'eval',
    usage:
      'sandwright eval add <run-id> | run [--only <issue...>] [--trials <n>] [--budget <usd>] [--stop-after <n>] [--repo <path>]',
    flags: ['add', 'run', '--only', '--trials', '--budget', '--stop-after', '--repo'],
    runIds: false,
    example: 'sandwright eval run --only 12 --trials 1',
  },
  {
    name: 'completion',
    usage: 'sandwright completion <bash|zsh|fish>',
    flags: ['bash', 'zsh', 'fish'],
    runIds: false,
    example: 'source <(sandwright completion zsh)',
  },
  {
    name: 'update',
    usage: 'sandwright update',
    flags: [],
    runIds: false,
    example: 'sandwright update',
  },
];
