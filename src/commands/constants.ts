import { homedir } from 'node:os';
import { join } from 'node:path';

export const COMMAND = {
  run: 'run',
  init: 'init',
  dashboard: 'dashboard',
  doctor: 'doctor',
  clean: 'clean',
  mcp: 'mcp',
  runs: 'runs',
  status: 'status',
  stop: 'stop',
  retry: 'retry',
  continue: 'continue',
  discard: 'discard',
  resolve: 'resolve',
  unresolve: 'unresolve',
  resume: 'resume',
  service: 'service',
  watch: 'watch',
  triage: 'triage',
  statusline: 'statusline',
  completion: 'completion',
  queue: 'queue',
} as const;

export const HELP_ARGS = ['--help', '-h', 'help'] as const;

export const USAGE = `sandwright: run Claude Code agents in parallel sandboxes, one branch each.

Usage:
  sandwright init                  Create .sandwright/ (config and briefs folder) in the current repo
  sandwright run [brief.md...]     Run briefs. With none given, every .sandwright/briefs/*.md
  sandwright run --issues [n...]   Run GitHub issues: the numbers given (labelled or not, skipping
                                   any with an open blocker), or every open agent-ready issue
                                   whose blockers are closed. An issue with an open pull request
                                   from a sandwright/ branch continues it
  sandwright run --pr <n...>       Continue these open pull requests, on their own branches
  sandwright triage                An agent judges open unlabelled issues: agent-ready, hitl or
                                   unclear. Labels only yours and trusted authors' (--dry-run,
                                   --json)
  sandwright run --issues --watch  Keep picking up ready issues until the budget runs out or Ctrl-C
  sandwright watch                 Watch every project in projects (config.json) in one process.
                                   add <path> / rm <path> edit the list, --list shows each state
  sandwright dashboard             Watch runs live in the browser (--lan: from your phone too)
  sandwright doctor                Check this machine, and the current repo, are ready to run
  sandwright clean                 Remove worktrees that stopped runs left behind (a plan, until --yes)
  sandwright mcp                   Let your coding agent read runs, logs and diffs (MCP, read-only)
  sandwright runs                  List recent runs with their ids, newest first (--json for scripts)
  sandwright runs --next           Ready issues in the order they'll run (priority:high, then
                                   unlabelled, then priority:low), and blocked ones (--json)
  sandwright runs <run-id>         Show one run, with any proposal it holds for you to apply (--json)
  sandwright status                What runs, what needs you, the queue, limits and the dashboard
                                   (--json for scripts, --watch: a live table of runs by batch)
  sandwright stop <run-id>         Stop one run, keeping its branch (--batch <batch-id>: a whole batch)
  sandwright retry <run-id>        Run the same task again, on a fresh branch
  sandwright continue <run-id>     Run the task again on the same branch, where the agent stopped
  sandwright discard <run-id>      Delete a run's local branch and record (a plan, until --yes)
  sandwright resolve <run-id...>   Mark runs handled: they leave Needs attention, keeping everything
                                   (--batch <batch-id>, --failed-before <time>, --reason "<text>")
  sandwright unresolve <run-id>    Undo resolve: the run needs attention again
  sandwright queue add --issues <n...>
                                   Queue a batch for this repo (--pr <n...>, --continue <run-id>).
                                   sandwright queue lists them, queue rm <batch-id> drops one
  sandwright queue run             Run the queued batches one at a time, each when the last ends
  sandwright resume                Pick up batches a restart or crash cut short (--yes: don't ask)
  sandwright service install       At each login, resume batches and start the dashboard, and
                                   sandwright watch when projects are set
                                   (launchd on macOS, systemd on Linux). uninstall removes it
  sandwright statusline            Your Claude Code status line: records plan usage for the
                                   dashboard (--then "<command>": show your own line instead)
  sandwright completion <shell>    Shell completions for bash, zsh or fish: commands, flags, run ids
  sandwright help                  Show this help (also --help, -h). sandwright <command> --help:
                                   that command, with an example

Run options:
  --repo <path>        Repo to run in (default: current folder)
  --parallel <n>       Runs at once (default: 2)
  --iterations <n>     Most agent passes per task (default: 10)
  --context-limit <n>  Hand a pass off to a fresh agent past 200000 tokens or 70% (default: off)
  --budget <time>      Stop the whole batch after 2h, 30m, 90s, or none (default: none)
  --watch              With --issues: keep checking for ready issues, and run each one found
  --poll <time>        With --watch: how often to check GitHub (default: 5m)
  --daily-budget <time> With --watch: most agent time per day, then wait for the next day
  --agent <name>       claude-code or codex (default: claude-code)
  --model <id>         The agent's model (default: claude-opus-5-5 for claude-code)
  --sandbox <name>     seatbelt or bwrap (default: seatbelt on macOS, bwrap elsewhere)
  --no-keep-awake      Let the machine sleep while the batch runs (default: kept awake)
  --merge              Merge runs that finish and pass their checks: issue runs on GitHub,
                       brief runs into the branch the repo has checked out (default: on)
  --no-merge           Leave every run on its branch, for you to review
  --triage             With --issues: run a triage pass first, then pick the ready issues
  --adopt-any          --issues: continue an issue's open pull request from any branch
  --fresh              --issues: start each issue on a new branch, though an earlier run kept one
  --ignore-blockers    --issues <n...>: run the issues named even when a blocker is open
  --skip-preflight     Start without first running the checks on the base branch

Dashboard options:
  --port <n>           Port (default: 4477)
  --lan                Also open it to phones on your network, behind a link with a fresh token
                       (default: this machine only, on 127.0.0.1)

Doctor options:
  --repo <path>        Repo to check (default: the current folder, if it's a git repo)
  --json               Print the checks as JSON

Clean options:
  --repo <path>        Repo to clean (default: current folder)
  --yes                Do it. Without it, clean only prints what it would do
  --force              Also remove worktrees with uncommitted changes
  --branches           Also delete sandwright/ branches merged into the default branch

Triage options:
  --repo <path>        Repo to triage (default: current folder)
  --dry-run            Print each decision, changing nothing on GitHub
  --json               Print the decisions as JSON

Run actions:
  --iterations <n>     continue: most agent passes for the new run (default: 10)
  --note "<text>"      continue: guidance for its next pass, after the task (2000 characters at most)
  --yes                discard: do it. Without it, discard only prints the commits it would lose
  --batch <batch-id>   resolve: every run of the batch that needs attention
  --failed-before <t>  resolve: every failed run that ended longer ago than 2h, 30m or 90s
  --reason "<text>"    resolve: why, such as "fixed in 0.10.1"

Examples:
  sandwright init
  sandwright run                                Every brief in .sandwright/briefs/
  sandwright run fix-login.md --parallel 1      One brief, alone
  sandwright run --issues                       Every ready issue
  sandwright run --issues 42 43 --budget 1h     Two issues, an hour at most
  sandwright run --issues --watch --budget 8h   Keep working through issues as they get ready
  sandwright run --pr 686                       Pick up a stalled pull request where it stopped
  sandwright run --repo ~/code/app --model claude-sonnet-5-5
  sandwright run --issues --no-merge            Every ready issue, as draft pull requests for you
  sandwright triage --dry-run                   See what triage would label, changing nothing
  sandwright run --issues --triage              Label what an agent can finish, then run it
  sandwright dashboard                          Open http://localhost:4477 to watch runs
  sandwright dashboard --lan                    Open the printed link on your phone, same Wi-Fi
  sandwright doctor                             Check your setup, with a fix for each problem
  sandwright clean                              See what clean would remove, changing nothing
  sandwright clean --branches --yes             Remove leftover worktrees and merged branches
  sandwright runs                               Find a run's id, like sandwright-fix-login-20261205-0930
  sandwright status                             What runs and what needs you, on one screen
  sandwright status --watch                     Watch runs refresh in place, q to quit
  source <(sandwright completion zsh)           Tab-complete commands, flags and run ids
  sandwright stop <run-id>                      Stop that run, keep its branch
  sandwright stop --batch 20261205-0930         Stop every run of that batch, like Ctrl-C
  sandwright retry <run-id>                     Try a failed run again from scratch
  sandwright continue <run-id> --iterations 5   Give an incomplete run five more passes
  sandwright continue <run-id> --note "The fixture is stale"
                                                Tell its next pass what you learned
  sandwright discard <run-id> --yes             Delete its local branch and record
  sandwright resolve --failed-before 2h --reason "fixed in 0.10.1"
                                                Clear failures a released fix handled
  claude mcp add sandwright -- sandwright mcp   Let Claude Code ask "what failed overnight, and why?"

Files:
  .sandwright/config.json          Project config: setup, checks, copyToWorktree, env, defaults
  .sandwright/.env                 Project token (keep it out of git)
  ~/.config/sandwright/config.json Machine config: skillsDir, sandbox, keepAwake, maxAgents,
                                   maxChecks, maxLoad, checkWorkers, defaults
  ~/.config/sandwright/env         Machine token, if the project has none
  Token keys: CLAUDE_CODE_OAUTH_TOKEN or ANTHROPIC_API_KEY for claude-code, OPENAI_API_KEY for codex
  Precedence: flags, then project, then machine, then built-in defaults

After a run:
  Each run works on its own branch, sandwright/<brief>-<time>.
  Logs: ~/.local/state/sandwright/logs/ (each run prints its tail -f command)
  Run state: ~/.local/state/sandwright/runs/, read by sandwright dashboard
  Control: ~/.local/state/sandwright/control/, stop requests and start locks for runs
  Slots: ~/.local/state/sandwright/slots/, one per agent running when maxAgents caps them.
  Pauses: ~/.local/state/sandwright/pauses/, the agent's plan limit and when it resets.
  A run waits queued until both --parallel and maxAgents allow it.
  Check slots: ~/.local/state/sandwright/check-slots/, one per run executing its checks. Runs
  take turns (maxChecks, default 1), and hold while the load is above maxLoad (default: cores).
  Each run's checks, by default the project's typecheck and test scripts, run in its sandbox
  when the agent says it's done, and a failure goes back to the agent for another pass.
  Finished runs are merged: issue runs as pull requests that close their issue, brief runs
  into the checked-out branch. With --no-merge, they wait on their branch, issue runs as drafts.
  Ctrl-C stops every run and keeps their branches.
  Batches: ~/.local/state/sandwright/batches/, each batch's plan, for sandwright resume.
  Plan usage: ~/.local/state/sandwright/usage.json, from sandwright statusline. Numbers only.
  Up next: ~/.local/state/sandwright/queues/, each repo's ready issues as last checked.
  Batch queue: ~/.local/state/sandwright/batch-queue/, each repo's batches waiting their turn.
  A run's id is its branch with - for /. Nothing sandwright stop, retry, continue, discard
  or resolve does touches a remote branch.

Colour and symbols show only on a terminal. NO_COLOR or a pipe gives plain text.

Docs: https://github.com/helderberto/sandwright#readme`;

const home = homedir();
const configDir = join(home, '.config', 'sandwright');

export const MACHINE_PATHS = {
  home,
  configFile: join(configDir, 'config.json'),
  envFile: join(configDir, 'env'),
  claudeHome: join(home, '.cache', 'sandwright', 'claude-home'),
  logsDir: join(home, '.local', 'state', 'sandwright', 'logs'),
  runsDir: join(home, '.local', 'state', 'sandwright', 'runs'),
  // Requests to a running batch, such as stopping one job, one file per run.
  controlDir: join(home, '.local', 'state', 'sandwright', 'control'),
  // One file per agent running, across every batch, when maxAgents caps them.
  slotsDir: join(home, '.local', 'state', 'sandwright', 'slots'),
  // One file per run executing its checks, across every batch, capped by maxChecks.
  checkSlotsDir: join(home, '.local', 'state', 'sandwright', 'check-slots'),
  // Each batch's plan, saved as it goes, for sandwright resume.
  batchesDir: join(home, '.local', 'state', 'sandwright', 'batches'),
  // One file per agent and login while its plan limit pauses runs, across every batch.
  pausesDir: join(home, '.local', 'state', 'sandwright', 'pauses'),
  // The Claude plan usage sandwright statusline last recorded.
  usageFile: join(home, '.local', 'state', 'sandwright', 'usage.json'),
  // Each repo's agent-ready issues in run order, as a watch or sandwright runs --next last read them.
  queuesDir: join(home, '.local', 'state', 'sandwright', 'queues'),
  // Each repo's batches waiting their turn, one file per batch, and the lock its runner holds.
  batchQueueDir: join(home, '.local', 'state', 'sandwright', 'batch-queue'),
  // Each paired device, with only a hash of its session token. Mode 600.
  devicesFile: join(home, '.local', 'state', 'sandwright', 'devices.json'),
  // The open pairing window, with only a hash of its code. Mode 600.
  pairingFile: join(home, '.local', 'state', 'sandwright', 'pairing.json'),
} as const;

// A run the budget catches mid-pass may finish it for this long, then stops and keeps its branch.
export const BUDGET_GRACE_MS = 15 * 60 * 1000;

// How often --watch checks GitHub for ready issues, without --poll.
export const DEFAULT_POLL_MS = 5 * 60 * 1000;

// Seatbelt puts each sandbox's temp dir under the host's. macOS caps socket paths at 104 characters,
// and the default /var/folders path pushes tools like tsx past it.
export const SEATBELT_TMPDIR = '/private/tmp';
