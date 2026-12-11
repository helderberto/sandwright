import { makeRun } from '#/test-support';

import { inboxSections } from './inbox-sections';

describe('inboxSections', () => {
  const asks = makeRun({ id: 'a', status: 'blocked', error: 'Pick a timeout.' });
  const stopped = makeRun({ id: 's', status: 'stopped', error: null });
  const failed = makeRun({ id: 'f', status: 'failed', error: null });

  it('puts what asks you first, then what continues, then what retries', () => {
    expect(
      inboxSections([failed, stopped, asks]).map(({ title, runs }) => [
        title,
        runs.map((r) => r.id),
      ]),
    ).toEqual([
      ['Asks you', ['a']],
      ['Continue', ['s']],
      ['Retry', ['f']],
    ]);
  });

  it('leaves out a section with no runs', () => {
    expect(inboxSections([asks]).map(({ title }) => title)).toEqual(['Asks you']);
  });
});
