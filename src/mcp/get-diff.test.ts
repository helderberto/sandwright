import type { Exec } from '#/exec';
import { UNTRUSTED_NOTICE } from './constants.ts';
import { fakeMcpDeps, fakeRun } from '#/test-support';
import { getDiff } from './get-diff.ts';
import type { McpDeps } from './types.ts';

const record = fakeRun({ id: 'sandwright-dark-mode-s1', branch: 'sandwright/dark-mode-s1' });

const REF = 'refs/heads/sandwright/dark-mode-s1';
const BASE = 'refs/remotes/origin/main';
const FLAGS = '--no-color --no-ext-diff --no-textconv';
const DIFF = [
  'diff --git a/theme.css b/theme.css',
  '+body { background: #000; }',
  '+/* key: ghp_abcdefghij1234 */',
  '',
].join('\n');

const replies: Readonly<Record<string, string>> = {
  'rev-parse --is-inside-work-tree': 'true\n',
  [`rev-parse --verify -q ${REF}`]: 'abc\n',
  'symbolic-ref -q refs/remotes/origin/HEAD': `${BASE}\n`,
  [`merge-base ${BASE} ${REF}`]: '1234567890abcdef\n',
  [`log --no-color --format=%h %s ${BASE}..${REF} --`]:
    'abc1234 Add dark mode\ndef5678 Fix contrast\n',
  [`diff ${FLAGS} --stat 1234567890abcdef ${REF} --`]: ' theme.css | 2 ++\n 1 file changed\n',
  [`diff ${FLAGS} 1234567890abcdef ${REF} --`]: DIFF,
};

const fakeGit =
  (overrides: Readonly<Record<string, string | Error>> = {}): Exec =>
  async (args) => {
    const reply = { ...replies, ...overrides }[args.join(' ')];
    if (reply === undefined || reply instanceof Error) {
      throw reply ?? new Error(`git ${args.join(' ')} failed`);
    }
    return reply;
  };

const depsWith = ({
  git = fakeGit(),
  isDirectory = async () => true,
}: {
  git?: Exec;
  isDirectory?: McpDeps['isDirectory'];
} = {}) =>
  fakeMcpDeps({
    readRuns: async () => [record],
    git: () => git,
    isDirectory,
    readSecrets: (repos) => (repos.includes(record.repo) ? ['plain-looking-value-123'] : []),
  });

const text = (result: Awaited<ReturnType<typeof getDiff>>) => result.content[0]?.text ?? '';

describe('getDiff', () => {
  it('returns the commits, stat and diff against the merge-base, masked and fenced', async () => {
    const result = await getDiff({ input: { id: record.id }, deps: depsWith() });

    expect(result.structuredContent).toEqual({
      id: record.id,
      repo: record.repo,
      branch: record.branch,
      baseBranch: 'origin/main',
      mergeBase: '1234567890abcdef',
      commits: [
        { sha: 'abc1234', subject: 'Add dark mode' },
        { sha: 'def5678', subject: 'Fix contrast' },
      ],
      stat: ' theme.css | 2 ++\n 1 file changed',
      diff: DIFF.replace('ghp_abcdefghij1234', '***'),
      truncated: false,
      diffBytes: Buffer.byteLength(DIFF.replace('ghp_abcdefghij1234', '***')),
      notice: UNTRUSTED_NOTICE,
    });
    expect(text(result)).toMatch(
      /^Run sandwright-dark-mode-s1: branch sandwright\/dark-mode-s1 is 2 commits ahead of origin\/main/,
    );
    expect(text(result)).toContain(UNTRUSTED_NOTICE);
    expect(text(result)).toContain('abc1234 Add dark mode');
    expect(JSON.stringify(result)).not.toContain('ghp_abcdefghij1234');
  });

  it("masks the secret values of the run's repo, whatever their shape", async () => {
    const git = fakeGit({
      [`diff ${FLAGS} 1234567890abcdef ${REF} --`]: '+const token = "plain-looking-value-123";\n',
    });

    const result = await getDiff({ input: { id: record.id }, deps: depsWith({ git }) });

    expect(JSON.stringify(result)).not.toContain('plain-looking-value-123');
    expect(result.structuredContent?.diff).toContain('+const token = "***";');
  });

  it('cuts the diff to maxBytes and says how to see more', async () => {
    const result = await getDiff({ input: { id: record.id, maxBytes: 40 }, deps: depsWith() });

    expect(result.structuredContent).toMatchObject({
      diff: 'diff --git a/theme.css b/theme.css\n',
      truncated: true,
    });
    expect(text(result)).toContain('The diff was cut to 40 of');
    expect(text(result)).toContain('maxBytes (up to 200000)');
  });

  it('refuses when the repo folder is gone', async () => {
    const result = await getDiff({
      input: { id: record.id },
      deps: depsWith({ isDirectory: async () => false }),
    });

    expect(result).toMatchObject({ isError: true });
    expect(text(result)).toBe("The run's repo folder doesn't exist: /home/me/code/app");
  });

  it('refuses when the folder is not a git repo', async () => {
    const git = fakeGit({ 'rev-parse --is-inside-work-tree': new Error('not a git repository') });

    const result = await getDiff({ input: { id: record.id }, deps: depsWith({ git }) });

    expect(result).toMatchObject({ isError: true });
    expect(text(result)).toBe("The run's repo folder isn't a git repo: /home/me/code/app");
  });

  it('says when the branch is gone', async () => {
    const git = fakeGit({ [`rev-parse --verify -q ${REF}`]: new Error('') });

    const result = await getDiff({ input: { id: record.id }, deps: depsWith({ git }) });

    expect(result).toMatchObject({ isError: true });
    expect(text(result)).toContain('no longer exists');
  });

  it('turns a git failure into an error result', async () => {
    const git = fakeGit({ [`merge-base ${BASE} ${REF}`]: new Error('git merge-base failed: x') });

    const result = await getDiff({ input: { id: record.id }, deps: depsWith({ git }) });

    expect(result).toMatchObject({ isError: true });
    expect(text(result)).toBe("git couldn't read the diff: git merge-base failed: x");
  });

  it('answers an unknown id with an error', async () => {
    const result = await getDiff({ input: { id: 'nope' }, deps: depsWith() });

    expect(result).toMatchObject({ isError: true });
  });
});
