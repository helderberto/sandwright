import type { Exec } from '#/exec';
import { DEFAULT_LABEL_NAMES } from './constants.ts';
import { syncLabels } from './sync-labels.ts';

const fakeGh = (existing: readonly string[]) =>
  vi.fn<Exec>(async (args) =>
    args[1] === 'list' ? JSON.stringify(existing.map((name) => ({ name }))) : '',
  );

describe('syncLabels', () => {
  it('creates the missing labels and edits the existing ones through gh', async () => {
    const gh = fakeGh(['hitl']);

    const lines = await syncLabels({ gh, names: DEFAULT_LABEL_NAMES, extra: [], dryRun: false });

    const calls = gh.mock.calls.map(([args]) => args.slice(0, 3).join(' '));
    expect(calls).toContain('label create agent-ready');
    expect(calls).toContain('label edit hitl');
    expect(lines).toContain('created  agent-ready');
    expect(lines).toContain('updated  hitl');
  });

  it('runs no create or edit with dryRun, and says what it would do', async () => {
    const gh = fakeGh([]);

    const lines = await syncLabels({ gh, names: DEFAULT_LABEL_NAMES, extra: [], dryRun: true });

    expect(gh.mock.calls.map(([args]) => args[1])).toEqual(['list']);
    expect(lines).toContain('would create  agent-ready');
  });

  it('creates the extra labels too', async () => {
    const gh = fakeGh([]);
    const extra = [{ name: 'needs-docs', color: 'ededed', description: 'Docs are due' }];

    const lines = await syncLabels({ gh, names: DEFAULT_LABEL_NAMES, extra, dryRun: false });

    expect(lines).toContain('created  needs-docs');
  });
});
