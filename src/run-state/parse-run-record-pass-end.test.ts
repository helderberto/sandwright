import type { RunPass } from '#/shared';
import { runRecord } from '#/test-support';
import { parseRunRecord } from './parse-run-record.ts';

const pass: RunPass = {
  number: 1,
  reason: 'first',
  prompt: 'Sort the list.',
  startedAt: '2026-12-05T09:30:02.000Z',
  endedAt: '2026-12-05T09:45:00.000Z',
  ended: 'handoff',
  contextSize: 142_000,
};

const record = runRecord({ currentPass: 1, passes: [pass] });

describe('parseRunRecord, a pass end', () => {
  it('keeps why a pass ended and its context size', () => {
    expect(parseRunRecord(record)?.passes).toEqual([pass]);
  });

  it('reads a pass from before pass ends as having no end or context size', () => {
    const old = { ...pass, ended: undefined, contextSize: undefined };

    expect(parseRunRecord({ ...record, passes: [old] })?.passes).toEqual([
      { ...pass, ended: null, contextSize: null },
    ]);
  });

  it('keeps a pass cost', () => {
    const costed = { ...pass, costUsd: 0.42 };

    expect(parseRunRecord({ ...record, passes: [costed] })?.passes).toEqual([costed]);
  });

  it('drops a cost that is not a number', () => {
    expect(parseRunRecord({ ...record, passes: [{ ...pass, costUsd: '0.42' }] })?.passes).toEqual([
      pass,
    ]);
  });

  it('reads an unknown pass end as none', () => {
    expect(parseRunRecord({ ...record, passes: [{ ...pass, ended: 'bored' }] })?.passes).toEqual([
      { ...pass, ended: null },
    ]);
  });

  it('keeps the agent and model a pass ran on', () => {
    const chosen = { ...pass, agent: 'codex', model: 'gpt-x' };

    expect(parseRunRecord({ ...record, passes: [chosen] })?.passes).toEqual([chosen]);
  });

  it('drops an agent that is unknown and a model that is not text', () => {
    const odd = { ...pass, agent: 'nope', model: 4 };

    expect(parseRunRecord({ ...record, passes: [odd] })?.passes).toEqual([pass]);
  });
});
