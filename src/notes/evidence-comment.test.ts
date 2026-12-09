import { shortRunId, type RunRecord } from '#/shared';
import { runRecord } from '#/test-support';
import { evidenceMarker, SECTION_LIMIT, WITHHELD } from './constants.ts';
import { evidenceComment } from './evidence-comment.ts';

const pass = {
  prompt: '',
  startedAt: '2026-12-05T09:30:02.000Z',
  endedAt: '2026-12-05T09:40:00.000Z',
  contextSize: null,
} as const;

const note = [
  '## Tried and dropped',
  '- a regex: too slow',
  '## Open questions',
  '- keep the old API?',
].join('\n');

const stuck = runRecord({
  status: 'incomplete',
  issue: { number: 7, title: 'Fix login' },
  issueUrl: 'https://github.com/o/r/issues/7',
  passes: [
    { ...pass, number: 1, reason: 'first', ended: 'check-failed' },
    { ...pass, number: 2, reason: 'check-failed', ended: 'out-of-passes' },
  ],
  handoff: {
    note,
    failedCheck: { command: 'npm test', output: 'FAIL login.test.ts\nexpected 200' },
  },
});

const SECTIONS = [
  '### Why it stopped',
  '### Evidence',
  '### What was tried',
  '### Where the work is',
  "### What's needed",
  '### How to continue',
];

const comment = (record: RunRecord) =>
  evidenceComment({ record, work: { commits: ['abc1234 feat: login'], secrets: [] } });

describe('evidenceComment', () => {
  it.each([
    ['out of passes', stuck],
    ['failed', { ...stuck, status: 'failed', error: 'idle for 600 seconds' }],
    ['review not passed', { ...stuck, error: 'Review not passed' }],
    ['blocked', { ...stuck, status: 'done', error: 'Not published: it changes .github/' }],
  ] as const)('has every section when the run is %s', (_why, record) => {
    const body = comment(record);

    expect(body).toContain(evidenceMarker(record.id));
    SECTIONS.forEach((section) => expect(body).toContain(section));
  });

  it('explains why it stopped, with the next step', () => {
    expect(comment({ ...stuck, error: 'Review not passed' })).toContain(
      'Review not passed. The reviewer still found blocking problems when its rounds ran out.\n\nNext: Read its findings, then continue or discard it',
    );
  });

  it("shows the failing check's command and last lines, and the reviewer's findings", () => {
    const body = comment({
      ...stuck,
      reviews: [
        {
          round: 1,
          at: '2026-12-05T09:50:00.000Z',
          verdict: 'changes',
          findings: [{ file: 'src/a.ts', line: 3, problem: 'no test' }],
        },
      ],
    });

    expect(body).toContain('`npm test` failed:\n\n```text\nFAIL login.test.ts\nexpected 200\n```');
    expect(body).toContain('src/a.ts:3: no test');
  });

  it('names the reviewer agent and model above its findings', () => {
    const body = comment({
      ...stuck,
      reviewAgent: 'codex',
      reviewModel: 'gpt-5.1',
      reviews: [
        {
          round: 1,
          at: '2026-12-05T09:50:00.000Z',
          verdict: 'changes',
          findings: [{ file: 'src/a.ts', line: 3, problem: 'no test' }],
        },
      ],
    });

    expect(body).toContain("The reviewer's findings (codex on gpt-5.1):");
  });

  it('lists each pass, then what was dropped', () => {
    const body = comment(stuck);

    expect(body).toContain('- Pass 1 (first): check-failed');
    expect(body).toContain('- Pass 2 (check-failed): out-of-passes');
    expect(body).toContain('- a regex: too slow');
  });

  it('links the branch to compare, and lists its commits', () => {
    const body = comment(stuck);

    expect(body).toContain('https://github.com/o/r/compare/sandwright/fix-login-20261205-0930');
    expect(body).toContain('abc1234 feat: login');
  });

  it("asks the agent's open question, and how to continue", () => {
    const body = comment(stuck);

    expect(body).toContain('- keep the old API?');
    expect(body).toContain(`sandwright continue ${shortRunId(stuck.id)} --note "…"`);
  });

  it('withholds agent text that looks like a secret', () => {
    const token = ['ghp', 'a'.repeat(36)].join('_');
    const body = comment({
      ...stuck,
      handoff: { note: `## Open questions\n${token}`, failedCheck: null },
    });

    expect(body).toContain(WITHHELD);
    expect(body).not.toContain(token);
  });

  it('withholds an error that looks like a secret, in why it stopped too', () => {
    const token = ['ghp', 'a'.repeat(36)].join('_');
    const body = comment({ ...stuck, status: 'failed', error: `push refused ${token}` });

    expect(body).toContain(`### Why it stopped\n\n${WITHHELD}`);
    expect(body).not.toContain(token);
  });

  it('withholds a commit subject that looks like a secret, and swaps its backticks', () => {
    const token = ['ghp', 'a'.repeat(36)].join('_');
    const body = evidenceComment({
      record: stuck,
      work: { commits: [`abc1234 feat: add ${token}`, 'def5678 fix: ``` end'], secrets: [] },
    });

    expect(body).toContain(WITHHELD);
    expect(body).not.toContain(token);
    expect(body).not.toContain('fix: ```');
  });

  it('trims each section', () => {
    const output = 'x'.repeat(SECTION_LIMIT * 3);
    const body = comment({ ...stuck, handoff: { note, failedCheck: { command: 't', output } } });

    expect(body).toContain('(trimmed)');
    expect(body.length).toBeLessThan(SECTION_LIMIT * 8);
  });
});
