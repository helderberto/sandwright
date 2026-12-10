import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Exec } from '#/exec';
import { runRecord } from '#/test-support';
import { createNotes } from './create-notes.ts';

const notStarted = runRecord({
  status: 'not-started',
  issue: { number: 7, title: 'Fix login' },
  issueUrl: 'https://github.com/o/r/issues/7',
});

describe('createNotes: a run that never started', () => {
  it('writes nothing on its issue, so the issue stays ready for the next batch', async () => {
    const gh = vi.fn<Exec>(async () => '');
    const notes = createNotes({
      mode: 'issue-and-pr',
      tools: { gh, git: gh },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      warn: vi.fn(),
    });

    await notes.track({ save: async () => {}, pullOf: () => null })(notStarted);
    await notes.finish({ record: notStarted, merged: false });

    expect(gh).not.toHaveBeenCalled();
  });
});
