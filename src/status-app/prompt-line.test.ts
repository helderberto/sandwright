import { shortRunId } from '#/shared';
import { makeRun, triaged } from '#/test-support';

import { promptLine } from './prompt-line.ts';
import { initialState } from './select.ts';

const sort = makeRun({ name: 'sort', status: 'failed' });
const short = shortRunId(sort.id);
const state = {
  ...initialState({ snapshot: { runs: triaged([sort]), maxAgents: 2, now: 0 }, width: 120 }),
};

describe('promptLine', () => {
  it('shows nothing with no prompt, action or notice', () => {
    expect(promptLine(state)).toBeNull();
  });

  it('shows the search query', () => {
    expect(promptLine({ ...state, overlay: 'search', query: 'api' })).toEqual({
      kind: 'info',
      text: '/api',
    });
  });

  it('asks for the note, naming the run', () => {
    expect(promptLine({ ...state, overlay: 'note', note: 'use zod' })?.text).toBe(
      `Note for the next pass of ${short} sort, or none: use zod`,
    );
  });

  it('names the run in the discard confirm', () => {
    expect(promptLine({ ...state, overlay: 'confirm' })?.text).toBe(
      `Discard ${short} sort? Its local branch and run record are deleted.`,
    );
  });

  it('shows the action in flight', () => {
    expect(promptLine({ ...state, pending: { action: 'retry', runId: sort.id } })?.text).toBe(
      `Retrying ${short}…`,
    );
  });

  it('shows the notice, with control sequences stripped', () => {
    const notice = { kind: 'error', text: 'gone\u001b[2J' } as const;

    expect(promptLine({ ...state, notice })).toEqual({ kind: 'error', text: 'gone' });
  });
});
