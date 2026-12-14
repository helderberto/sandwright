import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { claudeCode } from '#/agents';
import { loginHomeOf } from '#/host-setup';
import type { Job, RunContext } from '#/shared';
import { fakeSandbox, it } from '#/test-support';
import { COMPLETE_SIGNAL } from './parse-blocked.ts';
import { createRunner } from './runner.ts';
import { trackPass, trackPassEnd, trackReview } from './scripted-session.ts';

const context = (): RunContext => ({
  signal: new AbortController().signal,
  trackPass,
  trackPassEnd,
  trackCheck: async () => {},
  trackWait: async () => {},
  trackReview,
  trackActivity: () => {},
});

describe('a run that may escalate to another agent', () => {
  it("stages that agent's login in the sandbox home", async ({ tempDir }) => {
    const home = join(tempDir, 'home');
    await mkdir(join(home, '.codex'), { recursive: true });
    await writeFile(join(home, '.codex', 'auth.json'), 'staged', { mode: 0o644 });
    const brief = join(tempDir, 'brief.md');
    await writeFile(brief, 'Do the thing');
    const job = {
      name: 'r',
      brief,
      branch: 'sandwright/r-s1',
      model: '',
      maxIterations: 3,
      logPath: join(tempDir, 'r.log'),
      skillsDir: null,
      claudeHome: join(tempDir, 'claude-home'),
      loginHome: home,
      checks: [],
      promptArgs: {},
      issue: null,
      pull: null,
      review: false,
      failFirst: null,
      escalate: [{ agent: 'codex', model: 'm' }],
    } as unknown as Job;
    const { sandbox, session } = fakeSandbox({
      commands: { 'git rev-parse HEAD': { stdout: 'abc\n' } },
      passes: [{ iterations: [{}], commits: [{}], completionSignal: COMPLETE_SIGNAL, stdout: '' }],
    });
    const staged = vi.fn<(content: string) => void>();
    sandbox.create.mockImplementation(async () => {
      staged(await readFile(join(loginHomeOf(job), '.codex', 'auth.json'), 'utf8'));
      return session;
    });
    const gates = {
      checkSlots: { dir: join(tempDir, 'slots'), max: 1, intervalMs: 5 },
      load: { maxLoad: 8, read: () => 0, intervalMs: 5 },
    };

    await createRunner({ sandbox, agent: claudeCode, secrets: {}, gates })(job, context());

    expect(staged).toHaveBeenCalledWith('staged');
  });
});
