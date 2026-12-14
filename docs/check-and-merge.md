# Check and merge

To keep agents working without you, sandwright gives each run a way to prove its work, has a second agent review it, and lands what passes. All three are on by default: your `typecheck` and `test` scripts are the checks, a reviewer reads each run that passes them, and approved runs merge.

## Checks

Checks are commands a run must pass before it counts as done. By default they're your project's `typecheck` and `test` scripts from `package.json`, run with the package manager its lockfile points to, such as `pnpm run typecheck` and `pnpm run test`. To choose your own, list them in `.sandwright/config.json`:

```json
{ "checks": ["npm run lint", "npm run typecheck", "npm test"] }
```

`"checks": []` turns them off. A project without those scripts, such as one that isn't JavaScript, has no default checks: list its own.

The brief lists them for the agent, and says sandwright runs them, so the agent doesn't run the full set itself. Before it finishes, it runs only what covers its change: the tests next to the files it touched, and typecheck or lint for those files when the project can scope them. It runs long commands in the foreground, with their output, so it never sits silent until the idle limit stops it.

When the agent prints the completion signal, sandwright first scans the branch's diff for what looks like a secret: token shapes such as `sk-ant-` or `ghp_`, and the values of the secrets the run was given. Then it runs every check itself, in the run's sandbox, in order. If one fails, the run doesn't stop: the agent's next pass gets the task, the command that failed and the end of its output. It fixes the cause, reruns that one check, and signals again, and sandwright runs them all again. That repeats within `--iterations`. A run that still fails when its passes run out ends as `incomplete`, keeps its branch, and the rest of the batch carries on. The summary names the check that failed.

A change to a [guarded path](#guarded-checks) counts as a failed check, whichever agent made it: the next pass gets the guard's message and reverts the change or proposes it. A secret in the diff counts as a failed check too. The agent's next pass gets the file and line, never the matched text, and is told to build a fake secret in tests from parts, such as `['sk', 'live', 'f'.repeat(24)].join('_')`. The same scan still guards publishing, as the last check.

### Take turns for checks

Parallel runs overload a machine fast, and checks that time out on a busy machine fail for reasons the branch didn't cause. Three machine settings in `~/.config/sandwright/config.json` prevent that:

- **Check slots.** `maxChecks` (default `1`) caps how many runs execute their full checks at once, across every batch. The others wait in a "Waiting for a check slot" phase, shown in the dashboard as `running (waiting)`. A slot lives in `~/.local/state/sandwright/check-slots/`, and a crashed batch's slot is reclaimed.
- **Load gate.** A run doesn't start its agent, or its checks, while the 1-minute load average is above `maxLoad` (default: the host's CPUs, which its load average counts). It waits, says "Waiting for the load to drop", and goes on once the load falls.
- **Workers per check.** sandwright sets `VITEST_MAX_WORKERS` and `JEST_WORKERS` in the sandbox to `checkWorkers` (default: the sandbox's CPUs ÷ `maxChecks`), so a check can't start more workers than its share. A key in the project's `env` wins.

`sandwright doctor` warns when `maxChecks` × `checkWorkers` exceeds the sandbox's CPUs. See [Configuration](./configuration.md#what-each-setting-does) for how the sandbox's size sets the defaults.

```json
{ "maxAgents": 4, "maxChecks": 2, "maxLoad": 8, "checkWorkers": 4 }
```

### New tests must fail first

A passing suite doesn't prove the change was tested: a test that passes with or without the change checks nothing. So once the checks pass, sandwright takes the test files the run added or changed and runs them on the default branch's code. At least one must fail there by an assertion.

In the run's sandbox, sandwright:

1. Lists the files matching `testFiles` that the run added or changed since its branch started.
2. Checks out the commit the branch started from in a fresh git worktree, and puts those files over it. The worktree shares the run's `node_modules`.
3. Runs each file alone with `testCommand`, and counts the ones that fail an assertion.
4. Removes the worktree.

```mermaid
flowchart LR
    c[checks pass] --> t{new or changed<br/>test files?}
    t -- no --> r[review]
    t -- yes --> b[run each on the<br/>default branch's code]
    b -- one fails --> r
    b -- all pass --> a[next pass: these tests<br/>pass without your change]
    a --> c
```

If they all pass, the run gets another pass that says "These tests pass without your change: <files>. Add or fix a test that fails without it." That counts toward `--iterations` like a failed check. A run whose passes run out ends `incomplete`, with "new tests fail without the change" as its failing check.

A file that can't load there doesn't count: a missing import or export, a syntax error, or no tests collected. It fails there only because the branch adds what it imports, which proves nothing about behaviour. When every file fails only that way, the run gets another pass that says "These tests can't load on the default branch's code: <files>" and asks for a test that fails on behaviour. For example, keep the new helper out of the test's imports, or drive the change through code the default branch already has.

sandwright tells the two apart from the runner's JSON report in the command's output. Vitest (`--reporter=json`) and Jest (`--json`) are supported:

```json
{ "testCommand": "vitest run --reporter=json {files}" }
```

With any other output, such as `node --test`, sandwright has only the exit code, so every non-zero exit counts as a failure, as before.

The result shows as "New tests fail without the change: yes (3 of 4 failed on the default branch)" in the run's drawer, the summary and the pull request's body.

The step is skipped when:

- The run adds or changes no test file. The reviewer judges its tests, as before.
- The issue is labelled `refactor`: a refactor shouldn't change behaviour.
- The project sets `"failFirst": false`, or has neither a `testCommand` nor a `test` script.

`testFiles` and `testCommand` in `.sandwright/config.json` choose which files count as tests and how one runs. See [Configuration](./configuration.md#what-each-setting-does).

```json
{ "testFiles": ["test/**/*.js"], "testCommand": "node --test {files}" }
```

### Flaky tests

A check that fails on a test the branch never touched costs the agent passes it can't use. So when a test check fails, sandwright looks at the failure before it sends the agent back:

1. It finds the test files named in the output, among those `testFiles` matches. A failure that names none, or more than 5, is the branch's.
2. If the branch added or changed any of them, it stops: the failure is the branch's, and the agent gets another pass as usual.
3. It reruns each file alone with `testCommand`, in the same check slot, so no other run's checks start meanwhile.
4. A file that passes alone is flaky. One that fails alone is run on the base commit, as in the step above, and is flaky if it fails there too. Any file that fails alone and passes on base is the branch's.

When every file is flaky, the check counts as passed and the run goes on to the next one.

```mermaid
flowchart LR
    f[a test check fails] --> n{test files named,<br/>none added or<br/>changed by the branch?}
    n -- no --> a[next pass: the agent fixes it]
    n -- yes --> r[rerun each file alone]
    r -- passes --> k[flaky: check passes]
    r -- fails --> b[run on the base commit]
    b -- fails too --> k
    b -- passes --> a
```

Only the check that runs the tests gets this: a typecheck error in a test file is never flaky. It also needs a `testCommand`, so it is off with `"failFirst": false` and on a `refactor` issue.

The run records the flaky tests, and its pull request says so under "Checks".

### A check that fails on the base commit too

A check that still fails after the flaky step is run on the run's base commit, in a throwaway worktree that shares the run's `node_modules`. A stored [preflight](./commands-and-runs.md#preflight) result for that base sha answers instead, when it has one. Each command runs once per run.

- It fails there too: `main` is red, not the branch. The run ends as a machine stop with "Main is red: <check>" and gets no rework pass. The watch retries it with the usual backoff, at most 5 times, and then it goes to Needs attention. The [fix-main issue](#main-stays-green) handles `main`.
- It passes there: the failure is the branch's, and the agent gets another pass as usual.

The same check runs when the agent prints `<blocked>`: sandwright reruns the checks, and a failing one that also fails on the base commit makes the stop a machine stop instead of a question for you.

Each project keeps a list of its flaky test files in `~/.local/state/sandwright/control/flaky/`, with the runs that saw each one. On a file's third sighting, sandwright opens one issue labelled `flaky` with that evidence, on the host with `gh`. Later sightings comment on it.

A branch that adds or changes the failing test file never gets the benefit of the doubt.

### Screenshots of UI changes

Reviewing a UI change from a phone means seeing it, not checking out the branch. A project that sets `evidence` gets screenshots on each run's drawer in the dashboard. After the checks pass, sandwright runs the `evidence` command in the sandbox, once for each theme and width the project lists. The command writes its images to a folder it is given, such as a Playwright script that opens the changed pages.

```json
{
  "evidence": {
    "command": "pnpm exec playwright test e2e/evidence.spec.ts",
    "widths": [360, 768, 1280],
    "themes": ["light", "dark"]
  }
}
```

`widths` are in pixels, by default `[1280]`. `themes` is `light`, `dark` or both, by default `["light"]`: list both only when the project supports both. The command's env holds:

| Variable | Meaning |
|---|---|
| `SANDWRIGHT_EVIDENCE_DIR` | The folder to write images to. Created for you, inside the worktree. |
| `SANDWRIGHT_EVIDENCE_WIDTH` | The width in pixels, such as `360`. |
| `SANDWRIGHT_EVIDENCE_THEME` | `light` or `dark`. |

A Playwright spec reads them like this:

```ts
const width = Number(process.env.SANDWRIGHT_EVIDENCE_WIDTH);
const colorScheme = process.env.SANDWRIGHT_EVIDENCE_THEME === 'dark' ? 'dark' : 'light';
const dir = process.env.SANDWRIGHT_EVIDENCE_DIR ?? '.';

test.use({ viewport: { width, height: 900 }, colorScheme });

test('home', async ({ page }) => {
  await page.goto('/');
  await page.screenshot({ path: `${dir}/home.png`, fullPage: true });
});
```

Only `.png`, `.jpg`, `.jpeg`, `.webp` and `.gif` files count. Each image is scanned like the rest of a run's output: one whose name or bytes look like a secret, or hold one of the run's secret values, is not kept, and the log says so. The scan reads the bytes, so it can't see text drawn into the pixels: keep secrets out of the pages the command opens.

The images never leave your machine: nothing goes to GitHub, and the pull request gets no image and no comment. sandwright copies them into `~/.local/state/sandwright/logs/<run log name>.evidence/`, next to the run's log, so they outlive the worktree. The run file lists them in `evidence`, and the dashboard serves each one, behind the same sign-in as the rest of the dashboard, a paired phone included. It serves only a file the run's record names, and refuses any name that could leave the run's folder. The run drawer's Screenshots row shows each image, and a tap opens it full size. Evidence never fails a run: a command that fails only prints a warning, and the run lands as before.

### Guarded checks

A run must not pass by weakening what checks it. So the files that define the checks are guarded:

- `.sandwright/config.json`, and `.sandwright/policy.json`, the [risk tiers](#risk-tiers-by-path).
- The configs of the tools the checks run, such as `vitest.config.*`, `jest.config.*`, `eslint.config.*`, `.eslintrc*`, `tsconfig*.json` and `.prettierrc*`. sandwright finds the tools in the checks and in the `package.json` scripts they run.
- Any other path, or glob, you list in `checkGuard`: `{ "checkGuard": ["scripts/check/**", "pytest.ini"] }`.
- In `package.json`, the scripts a check runs, directly, through another script, or as its `pre` or `post` script. The rest of the file, such as dependencies, stays open.

While it works, the [guard](./sandbox-and-safety.md#guards) refuses an agent's edit to a guarded file, and tells it to propose the change instead. Claude Code's hook refuses the edit itself. For every agent, sandwright also checks the branch's diff after each pass and fails the pass with the same message. At publish, sandwright holds a branch whose diff changes a guarded file or a check's script, as with `.github/`. It works out the guarded set from the branch your checkout has, never the agent's, so a branch can't loosen what guards it. The run's error reads "Not published: it changes vitest.config.ts, which defines the checks" or "it changes the test script, which a check runs". Read the branch, then push or merge it yourself.

Tests aren't guarded: writing and fixing them is the agent's job.

A change that only tightens a check isn't held. For now that means `eslint-suppressions.json`: `pnpm lint` fails while an unused suppression is left in it, so an agent that fixes the code must delete the entry. A change to it passes when, parsed as JSON, the new file is a strict subset of the old one: entries removed or counts lowered, nothing added, no count raised, no rule renamed, and the file still valid. Anything else stays guarded.

- **While it works,** the guard lets an `Edit`, `Write` or `MultiEdit` through when the file it would leave only tightens the one on disk. It applies the edit to the file's text to find out, and refuses an edit it can't apply exactly once. A shell write, such as `sed -i` or a redirect, is refused as before: no command filter can read what the shell leaves.
- **At publish,** the branch is held unless its `eslint-suppressions.json` only tightens the base's. A deleted file, one that isn't valid JSON, or a new one is held. The hold reads "it changes eslint-suppressions.json, which defines the checks".
- **The reviewer** is told a tightening-only change to it is allowed, not a finding. Adding an entry, raising a count or renaming a rule is still one.

### Risk tiers by path

Auto-merge is on or off for the project. A policy file in the repo, `.sandwright/policy.json`, decides per path which pull requests wait for a person even when merging is on:

```json
{
  "default": "auto",
  "paths": {
    "src/auth/**": "review",
    "src/payments/**": "review",
    "migrations/**": "review",
    "docs/**": "auto"
  }
}
```

- `paths` maps a glob to a tier. `review` opens a ready pull request and leaves it for a human to approve and merge. `auto` merges on green checks and an approving reviewer, as today.
- A diff is `review` when any changed file matches a `review` glob. Review beats auto, so a broad `auto` glob never loosens a narrower `review` one. A file no glob matches gets `default`, which is `auto` when left out. Wildcards match names that start with a dot.
- The policy file itself and `.github/` are always `review`, whatever the file says. Agents can't edit the file: it is guarded like the config, so a run whose diff changes it is held at publish, as in [Guarded checks](#guarded-checks).
- sandwright reads the file from the default branch, never from the run's branch, so a run can't loosen the policy it is judged by.
- No file: nothing changes. An invalid file, or one sandwright can't read, fails safe: every pull request waits for a human. `sandwright doctor` parses the file and names the problem, such as an unknown tier.
- Tiers only apply when runs merge. With merging off, or `pullRequest.draft` on, pull requests wait for you as before.

A held pull request shows in Needs you as "Waiting for a human", with the path that held it. Merge it yourself once you've approved it. `holdPaths` still turn a run with person-only criteria into a draft, and the two work side by side.

### Lint on each edit

When one of the checks runs lint, such as `npm run lint`, sandwright gives Claude Code a `PostToolUse` hook on `Edit`, `Write` and `MultiEdit`, passed with `--settings`. After each edit, it runs your project's ESLint, from `node_modules/.bin/eslint`, with `--fix` on that file alone. If errors remain, the hook shows them to the agent, which fixes them right away instead of at the checks. It skips files ESLint ignores, and projects without ESLint installed. It runs no typecheck or tests, so each edit stays fast.

### Stop hook

A failed check costs the agent a whole pass. To catch most failures sooner, sandwright gives Claude Code a `Stop` hook, and the same hook on `SubagentStop`. It's passed with `--settings` in the sandbox, so your project commits nothing for it.

Each time Claude is about to stop, the hook looks at the files changed since the run's branch started. With none, it does nothing. Otherwise it runs your checks in the sandbox, stopping at the first that fails:

1. The test check, such as `npm test`. When the project's `test` script runs Vitest or Jest, the hook runs only the tests related to the changed files: `vitest related` or `jest --findRelatedTests`. Otherwise it runs the check whole.
2. The other checks, such as lint and typecheck, in the order you listed them.

```mermaid
flowchart LR
    s[Claude stops] --> f{files changed?}
    f -- no --> ok[exit 0: stop]
    f -- yes --> t[related tests, then the other checks]
    t -- pass --> ok
    t -- fail --> r{same failure again,<br/>after the hook sent it back?}
    r -- yes --> ok
    r -- no --> b[exit 2: output on stderr,<br/>Claude keeps working]
```

When a check fails, the hook prints its command and the end of its output on stderr, and exits 2: Claude reads it and keeps working, within the same pass. If Claude stops again with the same failure after the hook already sent it back, the hook exits 0 and lets it stop. sandwright's own checks then run as usual, and mark the run.

Before it runs anything, the hook drops the variables that point git at another repo, such as `GIT_DIR` and `GIT_WORK_TREE`. It keeps sandwright's no-push config.

The hook needs `node` 22.18 or later in the sandbox, from your toolchain. A run without checks gets no hook.

## Review

Checks prove the code builds and its tests pass. They don't say whether the change does what the task asks. So once the checks pass, a reviewer agent reads the run before it lands.

The reviewer is a separate `claude -p` in the run's sandbox, with no tools: it can't edit, commit or run anything. It gets the task, `git diff` against the default branch, and the repo's `AGENTS.md`, and nothing from the coding agent's session. It checks the acceptance criteria, bugs, scope creep, missing tests and the repo's conventions, and reports only blocking problems. Style is left to lint.

It answers in typed JSON: `{ "verdict": "approve" | "changes", "findings": [{ "file", "line", "problem" }] }`. Output that doesn't parse counts as `changes`, with a finding that says so, so a run never lands by accident.

```mermaid
flowchart LR
    a[agent works] --> c{checks pass?}
    c -- no --> a
    c -- yes --> r{reviewer}
    r -- approve --> l[publish and merge]
    r -- "approve, with a proposal" --> h[done, not published:<br/>you apply the proposal]
    r -- "changes, round 1" --> a
    r -- "changes, round 2" --> n[blocked:<br/>one question for you]
```

On `changes`, the findings become the brief for the agent's next pass on the same branch, then the checks and the review run again. After 2 rounds without approval, the run ends as `blocked` with one question for you, instead of a diff to read: [what the reviewer says, what the author says, and which side wins](./human-in-the-loop.md#a-review-that-doesnt-converge). The [Reviews tab](./dashboard.md#the-reviews-tab) lists it too. The rounds count against `--iterations` like any pass. A run from before this, "Review not passed", still shows its findings and can be continued, approved anyway or discarded.

### The review on the pull request

For an issue run, the conversation happens where people read it: the pull request. Once the checks pass, sandwright pushes the branch from your machine and opens the pull request as a draft. The reviewer still reads the diff in the sandbox, which never talks to GitHub. Then sandwright posts its review with `gh`:

- Each finding with a file and line becomes a line comment on that line. A finding with no line, or a line GitHub refuses because it's outside the diff, goes into the review's body.
- The verdict is the review's: approve, or request changes. GitHub refuses either on your own pull request, so sandwright then posts a plain review comment.

On `changes`, the author agent's next pass numbers the comments and ends with one answer per comment in a `<replies>` block: `1: fixed`, or `2: reply: why it didn't change`. After the checks pass again, sandwright pushes, posts each answer in its comment's thread, resolves the threads that were fixed, and posts the next review. Comments carry a marker, "Reviewer (agent):" or "Author (agent):", and are masked like the log.

```mermaid
sequenceDiagram
    participant S as Sandbox
    participant H as Host (gh, git)
    participant P as Pull request
    S->>S: checks pass, reviewer reads the diff
    S->>H: review: findings and verdict
    H->>P: push, open as draft (first round)
    H->>P: line comments, then the review
    P-->>S: changes: author fixes or replies
    S->>H: next review, with the author's replies
    H->>P: push, replies in threads, resolve fixed threads
    H->>P: approve: mark ready, then merge
```

Once approved, sandwright marks the pull request ready, and it merges when merging is on. With `--no-merge`, an approved pull request stays a draft for you. A run that picked up a pull request pushes to it and posts the review there.

These runs keep the review in the sandbox, as before, and their findings go in the run's record and the pull request's body:

- A run with no issue, such as a brief.
- A run whose branch sandwright may not push: it changes `.github/` or the checks, adds what looks like a secret, or carries a [proposal](#proposals-for-guarded-paths).
- A run where the push or a `gh` call fails after the checks pass. The failure goes in the run's log.

### Proposals for guarded paths

Agents may not change `.github/`, `CHANGELOG.md` or `eslint-suppressions.json`, except to [only tighten](#guarded-checks) the last: the [guard](./sandbox-and-safety.md#guards) refuses the edit. When a task needs a change there, the agent ends its final message with the exact change in a `<proposal>` block. The reviewer's prompt lists the guarded paths and the proposal, and the reviewer accepts a correct proposal in place of the edit, so the run can still pass review.

A run whose diff and proposal the reviewer approves ends as `done`, but sandwright doesn't publish or merge it. Its error reads "Not published: it proposes a change to a guarded path", and its record keeps the proposal. The run's drawer and `sandwright runs <run-id>` show it. Apply it to the branch, then push or merge it yourself, as with a branch that changes `.github/`. A proposal is agent text: it's masked like the log, and the dashboard shows it as untrusted text.

Each round's verdict and findings go in the run's record, its log and its pull request's body. The dashboard shows a **Reviewing** phase while the reviewer works, and each round in the run's drawer. Findings are agent text: the dashboard shows them as untrusted text, and they're masked like the log.

The review is on by default. Pass `--no-review`, or set `"review": false` in a config's `defaults`, to skip it. `"reviewModel"` in `defaults` picks the reviewer's model; left out, it's the run's own. `"reviewAgent"` picks a different agent to review: see [Choose the reviewer](./configuration.md#choose-the-reviewer). A project with no checks still gets the review, after the secret scan.

## Merging

Merging is on by default: agents never wait for you to land their work. Every run that finishes with commits, and passes its checks, lands:

| Task | What merging does |
|---|---|
| GitHub issue | Opens the pull request ready, not as a draft, and squash-merges it, which closes the issue. If branch protection holds the merge back, such as required CI, it turns on auto-merge, and GitHub merges when CI passes. |
| Brief | Merges the branch into the branch your repo has checked out, with a merge commit, on your machine only. Nothing is pushed. |

```mermaid
flowchart LR
    t[task] --> a[agent works] --> d{done?}
    d -- no, passes left --> a
    d -- signals done --> c{checks pass<br/>in the sandbox?}
    c -- "no: failure goes back" --> a
    c -- yes --> r{reviewer approves?}
    r -- "no: findings go back" --> a
    r -- yes --> m{--no-merge?}
    m -- no --> l[merged]
    m -- yes --> b[branch or draft PR<br/>for you]
    a -- passes run out --> i[incomplete:<br/>branch kept for you]
```

To keep a batch for review, pass `--no-merge`, or set `"merge": false` in a config's `defaults`. A run with no checks, because the project has no `typecheck` or `test` script and lists none, merges as soon as the agent says it's done, so give it checks before you rely on it.

A run that [picked up an open pull request](./tasks.md#pick-up-an-open-pull-request) lands the same way, on that pull request. sandwright pushes to its branch instead of opening a new one, comments with the commits it added, then merges it. With `--no-merge`, the pull request stays open for you. sandwright pushes without force, so the agent merges the default branch in rather than rebasing.

### Notes in the pull request

Every pull request a run opens or picks up gets a **Notes** section in its body, from the run's handoff note: the decisions the agents made and why, what they tried and dropped, and each review round's verdict. It sits next to the code it explains, and the pull request links its issue. On a pull request the run [picked up](./tasks.md#pick-up-an-open-pull-request), the section is updated after every pass. Otherwise it's written when the pull request opens.

Agent text is scanned for secrets, and each section is trimmed, as on the [issue](./tasks.md#notes-on-the-issue). `"notes": "off"` in `.sandwright/config.json` turns it off.

### The order

Merges run one at a time after the batch. Ready branches merge in order of risk: the ones other open issues wait for first, then the fewest files changed, then the fewest lines, then queue order.

A large branch merged first forces every small one behind it to catch up and maybe conflict, so the small ones go first. Each pull request merged first moves `main`, so the ones after it may no longer merge cleanly. Before each pull request merges, sandwright fetches `main` on your machine. When the run's branch is behind, sandwright opens a fresh sandbox on that branch, merges `origin/main` in, and runs the checks there:

- A clean merge with passing checks: sandwright pushes the branch and merges the pull request, then moves to the next one.
- A conflict or a failing check: the run gets one more pass with the agent. Its prompt says `main` moved, and names the conflicting files or the failed check with the end of its output. Then sandwright merges and runs the checks again.
- Still failing: the pull request stays open, and the run needs attention, with the reason, such as "Not merged: origin/main moved, and the branch conflicts with it in src/sort.ts".

```mermaid
flowchart LR
    n[next pull request] --> b{behind main?}
    b -- no --> m[push and merge]
    b -- yes --> u[fresh sandbox:<br/>merge main, run checks]
    u -- pass --> m
    u -- "conflict or failed check" --> a[one agent pass:<br/>main moved]
    a --> u2[merge main, run checks]
    u2 -- pass --> m
    u2 -- fail --> o[pull request stays open:<br/>needs attention]
    m --> n
    o --> n
```

That pass gets the run's `--iterations` again, as its own limit. A brief run merges into your checked-out branch as before, with no update.

A run that doesn't merge, because it conflicts with an earlier merge, changes `.github/` or [the checks](#guarded-checks), [proposes a change to a guarded path](#proposals-for-guarded-paths), adds what looks like a secret, or finds no branch checked out, keeps its branch and the summary says why. `sandwright continue <run-id>` gives it another pass.

With `--no-merge`, nothing changes: no update, no merge.

### Main stays green

Each branch passed its checks against the `main` it saw. Two merges can still interact in a way neither covers, and every run after them inherits the failure.

Before a batch's first merge, sandwright learns whether `main` is green. The batch's [preflight](./commands-and-runs.md#preflight) reads the CI result of the base commit with `gh` on the host, and runs the checks locally only when the repo has no CI. A failing test file is rerun serially once before it counts. After each pull request merges, it fetches `main` and runs the project's checks on it, in a check slot like any other run's checks. There is no serial rerun here: a failure that only shows when tests run in parallel still triggers a revert.

- **Passed:** the next merge goes ahead.
- **Failed, and `main` was green before the merge:** sandwright opens a pull request that reverts the merge's commit (a merge commit against its first parent), with the same code as `sandwright revert <run-id>`, and merges it with the project's `merge.method` and `merge.deleteBranch`. It reopens the run's issue with the failing command, the end of its output and the revert's link, as the note for the next run.
- **Failed, but it was a person's merge, or `main` was already red:** nothing is reverted. The failure is only reported. A person's merge is never reverted.
- **The revert fails:** the summary says why, and the issue stays closed.

A red `main` that nobody reverts, from the preflight or from a held merge, opens one issue, "Main is red: <check> fails at <sha>". It carries the end of the failing output with secrets masked, and the `priority:high` and `agent-ready` labels, so the watch picks it before other issues. Its body holds a `sandwright:fix-main` marker, and no second issue opens while one is open. It closes with a comment once a preflight or a merge check finds `main` green.

A revert that merged stays on the run's record, with its pull request and the failing check. The [Since yesterday](./human-in-the-loop.md#since-yesterday) strip lists it.

`main` counts as green again once a revert merged. A merge that only turned on auto-merge isn't checked, since it hasn't landed yet.

```mermaid
flowchart LR
    m[pull request merged] --> c[run the checks on the<br/>fetched main, in a check slot]
    c -- pass --> n[next pull request]
    c -- fail --> w{ours, and main<br/>was green before?}
    w -- no --> r[report the failure only]
    w -- yes --> v[open and merge a revert pull request]
    v --> o[reopen the issue with<br/>the failure as a note]
    r --> n
    o --> n
```

The batch summary shows "main checked after merge" for each merge, and any revert with its reason.

## Keep pull requests current

The default branch also moves outside a batch, such as when you merge a pull request yourself. Open sandwright pull requests can then conflict with it, or fail their checks against it. sandwright catches them up, so you don't run `sandwright run --pr <n>` for each.

- **A watch** checks on each poll whether the default branch moved since the last one. It always checks on its first poll.
- **A batch**, `sandwright run --issues` without `--watch`, checks once before it starts.

A check lists the open pull requests from `sandwright/` branches. For each one, it fetches the branch and decides conflicts with `git merge-tree` on the host, since GitHub's `mergeable` can read `UNKNOWN` right after the default branch moves. It also reads the checks that failed on the pull request. Each one that conflicts or fails gets a catch-up run, which does what `run --pr` does: the agent merges the default branch into the pull request's branch, resolves the conflicts, and the checks run again. sandwright pushes without force, then merges it when the batch merges. The default branch is merged in, not rebased onto: pull requests are squash-merged, so the default branch's history is the same either way.

```mermaid
flowchart LR
    p[poll] --> m{default branch<br/>moved?}
    m -- no --> w[wait]
    m -- yes --> l[list open<br/>sandwright PRs]
    l --> s{conflicts or<br/>fails checks?}
    s -- no --> w
    s -- yes --> c[catch-up run,<br/>as run --pr]
    c -- ends short, first try --> c
    c -- ends short, second try --> o{"sandwright's own PR?<br/>sandwright/ branch<br/>and a run record"}
    o -- no, a person's --> n["Needs attention:<br/>Couldn't catch up with main"]
    o -- yes --> x[close the PR with a comment,<br/>keep its branch]
    x --> f[fresh run from the current main,<br/>with the old note and diff pointer]
    f -- lands --> w
    f -- ends short --> h["issue marked hitl,<br/>both reasons"]
```

- **Bounded.** A watch tries each pull request at most twice for each commit the default branch moves to. A batch tries once. A catch-up that still ends short goes to Needs attention as "Couldn't catch up with main", naming the conflicting files or the failing checks. A person's pull request stays open for you.
- **Counted like other runs.** Catch-up runs take slots under `--parallel` and `maxAgents`, count against `--budget` and `--daily-budget`, and show in the dashboard with origin `pr`.
- **Start over, once.** When a watch's second catch-up ends short on a pull request sandwright opened, sandwright closes it with a comment saying why and keeps its branch. It then runs the issue again from the current default branch. A batch tries once and leaves the pull request to you. The new run gets the old run's handoff note and a pointer to the kept branch's diff. A pull request is sandwright's when its branch starts with `sandwright/` and a run record exists for it, since authors can't tell: both are you. Any other pull request is never closed.
- **Then escalate.** The restart is marked on the issue. If the restarted run can't land, or its pull request also gets stuck, the issue is labelled `hitl` (and loses `agent-ready`) with both reasons. Failed runs count toward the project's health gate like any other run.
- A pull request the batch already works on, because it closes one of the batch's issues, gets no second run.
- **A run that ends `done` but didn't merge.** A restarted run can end `done` while its merge failed. Its record keeps the "Not merged" reason as its failure cause, so it counts toward the health gate's streak like a failed run.

### Blocked chains

An issue blocked by another waits for it to close. When the blocker's pull request is stuck, for example it conflicts with main, the chain behind it stops, and sandwright says so:

```mermaid
flowchart LR
    b["#9: PR stuck,<br/>conflicts with main"] -. blocks .-> a["#12: waits on #9"]
    a --> r["sandwright runs --next:<br/>#12 waits on #9, stuck: conflicts with main"]
    b --> v["run view of #9, and<br/>Needs attention, first"]
```

- `sandwright runs --next` adds a Stuck section after the blocked issues, and `--json` a `stuck` list.
- `sandwright runs <id>` on the blocker's run shows the chains it holds up, as `Stops` lines.
- The dashboard's Needs attention shows the same lines on the blocker's row, and sorts a stuck blocker first.

### Runs that change the same file

Two runs without area labels can edit the same file, and nobody notices until the merge conflicts. While runs work, sandwright compares the files each running run has changed against its base, as each pass ends. When two runs of a repo share a file, both are flagged. The later run is told in its next prompt:

```mermaid
flowchart LR
    a["Run A (earlier) changes src/b.ts"] --> c{"Same file<br/>as run B?"}
    b["Run B (later) changes src/b.ts"] --> c
    c -- yes --> f["Both flagged in runs<br/>and the dashboard"]
    f --> p["B's next prompt names the file and A:<br/>narrow the change, or wait for A to merge"]
    c -- no --> n["Nothing to flag"]
```

- `sandwright runs` adds `(overlaps #12)` to the status of each flagged run, and `sandwright runs <id>` an `Overlap` line naming the files and the other run.
- The dashboard shows the same lines on both runs' rows.
- Only the later run is asked to narrow its change, or to say in its handoff note that it should wait. The earlier run's prompt doesn't change.
- A flag clears once either run stops running.

### Main moved under a running run

A run that works while a pull request merges doesn't know `main` moved until its own merge. A renamed function it still calls only fails then. So when a merge lands, every other run still working in the same repo gets a note in its next prompt:

```mermaid
flowchart LR
    m["Pull request merged"] --> r["Read its title and file names"]
    r --> w["Left for each other running run of the repo"]
    w --> p["Its next prompt lists the pull request and files"]
```

- The note names the merged pull request and its changed files, up to 20, never the diff. The run reads the pull request itself if it needs more.
- A run that finishes before its next pass never sees it. The first prompt doesn't carry it.
- A merge that only turned on auto-merge sends nothing, since it hasn't landed yet. Neither does a merge by a person.

## Overlapping pull requests

Two runs on the same code area conflict at merge time when one already has an open pull request. Before a run starts, sandwright compares the issue's area labels (the `area` role in the labels mapping, `area:` by default) with those of the open sandwright pull requests. On an overlap, the run waits until that pull request merges or closes. `sandwright runs` and the dashboard show it as queued, "waits for area:dashboard (PR #1010)".

```mermaid
flowchart LR
    r[run about to start] --> o{open sandwright PR<br/>shares an area?}
    o -- no --> s[start]
    o -- yes --> w["wait, queued:<br/>waits for area (PR #n)"]
    w -- PR merges or closes --> o
```

- **Only sandwright's pull requests hold.** A pull request is sandwright's when its branch starts with a recorded prefix and a run record exists for it. A person's pull request never holds a run.
- **Areas come from the run that made the pull request.** A run is never held by the pull request that closes its own issue.
- **Rechecked every minute.** The wait holds a `--parallel` slot. A stop, or a failed read of GitHub, ends it and the run goes on.
- This adds to the area holds between runs of one batch, which still apply.

## Make the gate stronger

Your checks run the agent's version of your tests, so an agent can weaken them on its branch. [Guarded checks](#guarded-checks) hold back a change to the check config and scripts, not to the tests. For issue runs, the stronger gate is GitHub's: protect your default branch with required CI and allow auto-merge in the repo's settings. CI runs from `.github/`, which a run can't change, so a pull request only merges once your real pipeline passes. Start with low-risk tasks, and read what merged. [ADR 0012](./adr/0012-checks-in-the-loop-and-opt-in-merge.md) and [ADR 0013](./adr/0013-merge-by-default.md) explain the design.

---

Previous: [Give it tasks](./tasks.md) · Next: [Where you come in](./human-in-the-loop.md)
