import { shortRunId } from '#/shared';

import { DisplayContext } from '@/components/display-context';
import { DEFAULT_DISPLAY } from '@/lib/display';

import { TooltipProvider } from '@/components/ui/tooltip';
import type { Landing } from '@/lib/landing';
import type { RunRecord } from '@/lib/types';
import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/render';

import { RunRow } from './run-row';

const now = Date.parse('2026-01-10T10:15:00.000Z');

const renderRow = (run: RunRecord, landing: Landing | null = null) =>
  render(
    <DisplayContext value={{ ...DEFAULT_DISPLAY, utc: true }}>
      <TooltipProvider>
        <ul>
          <RunRow
            run={run}
            landing={landing}
            now={now}
            last={false}
            selected={false}
            showModel
            onOpen={() => {}}
          />
        </ul>
      </TooltipProvider>
    </DisplayContext>,
  );

describe('RunRow', () => {
  it('names the agent beside the model', () => {
    renderRow(makeRun({ agent: 'codex', model: 'gpt-5.1-codex-max' }));

    expect(screen.getAllByText('codex · gpt-5.1-codex-max').length).toBeGreaterThan(0);
  });

  it('names the agent a fallback chain handed the run to', () => {
    const handover = {
      from: 'claude-code',
      to: 'codex',
      reason: 'its plan limit resets at 2026-01-10T15:00:00.000Z',
      at: '2026-01-10T10:06:05.000Z',
      afterPass: 1,
    };
    renderRow(makeRun({ agent: 'codex', model: 'gpt-5.5', switches: [handover] }));

    expect(screen.getAllByText('codex · gpt-5.5').length).toBeGreaterThan(0);
  });

  it('names Claude Code for a run recorded before agents were chosen', () => {
    renderRow(makeRun({ agent: null, model: 'claude-opus-5-5' }));

    expect(screen.getAllByText('claude-code · claude-opus-5-5').length).toBeGreaterThan(0);
  });

  it('names the full branch where a narrow row cuts it short', () => {
    const run = makeRun({ branch: 'sandwright/42-a-long-branch-name-20260110-1000' });
    renderRow(run);

    expect(screen.getByTitle(run.branch)).toHaveTextContent(run.branch);
  });

  it('shows the short id with a copy button', () => {
    renderRow(makeRun({ id: 'sandwright-dark-mode-20260110-1000' }));

    const short = shortRunId('sandwright-dark-mode-20260110-1000');
    expect(screen.getByText(short)).toBeDefined();
    expect(screen.getByRole('button', { name: `Copy run id ${short}` })).toBeDefined();
  });

  it('labels the run with its origin, beside its issue number', () => {
    renderRow(makeRun({ origin: 'pr', issue: { number: 42, title: 'Sort' } }));

    const title = screen.getByRole('button', { name: '#42 Sort' });
    expect(title.parentElement).toContainElement(screen.getByTitle('Origin: PR'));
  });

  it('says why a done run was held back at publish', () => {
    renderRow(makeRun({ status: 'done', error: 'Not published: it changes .github/ci.yml' }));

    expect(screen.getByText('held: .github change')).toBeDefined();
  });

  it('says a pull request was left open by a conflict', () => {
    renderRow(
      makeRun({
        status: 'incomplete',
        prUrl: 'https://github.com/me/app/pull/84',
        error: 'Not merged: the branch conflicts with origin/main',
      }),
    );

    expect(screen.getByText('PR open: conflicts')).toBeDefined();
  });

  it('shows no origin label for a run recorded before origins were', () => {
    renderRow(makeRun({ origin: null }));

    expect(screen.queryByTitle(/^Origin:/)).toBeNull();
  });

  it('shows the pass a running run is on, of its most', () => {
    renderRow(makeRun({ status: 'running', finishedAt: null, currentPass: 2, maxIterations: 10 }));

    expect(screen.getByText('pass 2 of 10')).toBeDefined();
  });

  it('shows no pass once the run has finished', () => {
    renderRow(makeRun({ status: 'done', currentPass: 2 }));

    expect(screen.queryByText(/^pass \d/)).toBeNull();
  });

  it('shows no pass for a running run recorded before passes were', () => {
    renderRow(makeRun({ status: 'running', finishedAt: null, currentPass: null }));

    expect(screen.queryByText(/^pass \d/)).toBeNull();
  });

  it('shows the phase of a running run, and what its agent is doing now', () => {
    renderRow(
      makeRun({
        status: 'running',
        finishedAt: null,
        phase: 'working',
        currentPass: 2,
        lastActivityAt: '2026-01-10T10:14:00.000Z',
        activity: 'Editing src/x.ts',
      }),
    );

    expect(screen.getByText('Working')).toBeDefined();
    expect(screen.getByText('pass 2 of 10')).toBeDefined();
    expect(screen.getByText('Editing src/x.ts')).toBeDefined();
    expect(screen.queryByText(/^quiet for/)).toBeNull();
  });

  it('shows the check a checking run is on', () => {
    renderRow(
      makeRun({
        status: 'running',
        finishedAt: null,
        phase: 'checking',
        phaseDetail: 'npm test, 2 of 3',
      }),
    );

    expect(screen.getByText('Checking')).toBeDefined();
    expect(screen.getByText('npm test, 2 of 3')).toBeDefined();
  });

  it('says how long the agent has been quiet past 5 minutes', () => {
    renderRow(
      makeRun({
        status: 'running',
        finishedAt: null,
        phase: 'working',
        lastActivityAt: '2026-01-10T10:08:00.000Z',
      }),
    );

    expect(screen.getByText('quiet for 7m')).toBeDefined();
  });

  it('says why a queued run waits', () => {
    renderRow(
      makeRun({
        status: 'queued',
        startedAt: null,
        finishedAt: null,
        waitingFor: { reason: 'machine', limit: 3 },
      }),
    );

    expect(screen.getByText('waiting for the machine cap (3 of 3 agents)')).toBeDefined();
  });

  it('says when a paused run resumes', () => {
    renderRow(makeRun({ status: 'paused', finishedAt: null, resumesAt: null }));

    expect(screen.getByText('Plan limit reached, tries again every 15 minutes')).toBeDefined();
    expect(screen.getAllByText('Paused').length).toBeGreaterThan(0);
  });

  it('explains an idle agent in the error line, not its raw message', () => {
    renderRow(
      makeRun({
        status: 'failed',
        error:
          'Agent idle for 1800 seconds — no output received. Increase the idleTimeoutSeconds option to allow longer silences.',
      }),
    );

    expect(screen.getByText('The agent went quiet for 30 minutes')).toBeDefined();
    expect(screen.queryByText(/Increase the idleTimeoutSeconds/)).toBeNull();
  });

  it('says a done run lands when its batch ends', () => {
    renderRow(makeRun(), { kind: 'waiting' });

    expect(screen.getByText('Lands when the batch ends')).toBeDefined();
  });

  it('shows the pull request number and its state as text, not an icon alone', () => {
    const url = 'https://github.com/me/my-app/pull/84';
    renderRow(makeRun({ prUrl: url }), { kind: 'merged', number: 84, url });

    const links = screen.getAllByRole('link', { name: 'PR #84 merged' });
    expect(links.map((link) => link.textContent)).toEqual(['#84 merged', '#84 merged']);
  });

  it('shows when it started, relative and exact, and how long it took', () => {
    renderRow(
      makeRun({
        status: 'done',
        startedAt: '2026-01-10T10:00:00.000Z',
        finishedAt: '2026-01-10T10:05:30.000Z',
      }),
    );

    expect(screen.getAllByText('15m ago').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Jan 10, 10:00:00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('5m 30s').length).toBeGreaterThan(0);
  });

  it('shows a running run duration up to now', () => {
    renderRow(
      makeRun({ status: 'running', startedAt: '2026-01-10T10:10:00.000Z', finishedAt: null }),
    );

    expect(screen.getAllByText('5m 00s').length).toBeGreaterThan(0);
  });
});
