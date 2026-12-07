import { fakeRun } from '#/test-support';
import { createRedact } from './create-redact.ts';
import { redactRecord } from './redact-record.ts';

describe('redactRecord', () => {
  it('masks secrets in the text fields an agent can write to', () => {
    const redacted = redactRecord({
      record: {
        ...fakeRun(),
        name: 'leak-ghp_abcdefghij1234',
        error: 'auth failed for sk-ant-abcdefghij',
        issue: { number: 7, title: 'Rotate AKIAABCDEFGHIJKLMNOP' },
      },
    });

    expect(redacted).toMatchObject({
      name: 'leak-***',
      error: 'auth failed for ***',
      issue: { number: 7, title: 'Rotate ***' },
    });
  });

  it("masks secrets in the reviewer's findings", () => {
    const token = ['sk', 'ant', 'abcdefghij'].join('-');
    const redacted = redactRecord({
      record: {
        ...fakeRun(),
        reviews: [
          {
            round: 1,
            at: '2026-12-05T09:55:00.000Z',
            verdict: 'changes',
            findings: [{ file: `src/${token}.ts`, line: 1, problem: `Hardcodes ${token}` }],
          },
        ],
      },
    });

    expect(redacted.reviews[0]?.findings[0]).toEqual({
      file: 'src/***.ts',
      line: 1,
      problem: 'Hardcodes ***',
    });
  });

  it('masks secrets in the paths of the files the run changed', () => {
    const token = ['sk', 'ant', 'abcdefghij'].join('-');
    const redacted = redactRecord({
      record: {
        ...fakeRun(),
        diff: {
          files: [{ path: `src/${token}.ts`, added: 1, removed: 0 }],
          added: 1,
          removed: 0,
          compareUrl: null,
        },
      },
    });

    expect(redacted.diff?.files).toEqual([{ path: 'src/***.ts', added: 1, removed: 0 }]);
  });

  it('masks secrets in the handoff note and the failed check output', () => {
    const value = ['private', 'value', '42'].join('-');
    const redacted = redactRecord({
      record: {
        ...fakeRun(),
        handoff: {
          note: `Next: use ${value}`,
          failedCheck: { command: 'npm test', output: `FAIL ${value}` },
        },
      },
      redact: createRedact([value]),
    });

    expect(redacted.handoff).toEqual({
      note: 'Next: use ***',
      failedCheck: { command: 'npm test', output: 'FAIL ***' },
    });
  });

  it('masks secrets in the proposal for a guarded path', () => {
    const redacted = redactRecord({
      record: { ...fakeRun(), proposal: `Set ${['sk', 'ant', 'abcdefghij'].join('-')} in CI` },
    });

    expect(redacted.proposal).toBe('Set *** in CI');
  });

  it('masks secrets in the reason a run was resolved', () => {
    const redacted = redactRecord({
      record: {
        ...fakeRun(),
        resolvedReason: `rotated ${['sk', 'ant', 'abcdefghij'].join('-')}`,
      },
    });

    expect(redacted.resolvedReason).toBe('rotated ***');
  });

  it('masks secrets in the note a continue gave', () => {
    const text = `Use ${['sk', 'ant', 'abcdefghij'].join('-')} for the fixture`;
    const redacted = redactRecord({
      record: { ...fakeRun(), note: { text, addedAt: '2026-12-05T09:29:00.000Z' } },
    });

    expect(redacted.note).toEqual({
      text: 'Use *** for the fixture',
      addedAt: '2026-12-05T09:29:00.000Z',
    });
  });

  it("masks secrets in the agent's activity", () => {
    const redacted = redactRecord({
      record: {
        ...fakeRun(),
        activity: `Running curl -H ${['sk', 'ant', 'abcdefghij'].join('-')}`,
      },
    });

    expect(redacted.activity).toBe('Running curl -H ***');
  });

  it('masks with the redact given, such as one that knows secret values', () => {
    const redacted = redactRecord({
      record: { ...fakeRun(), error: 'push failed: plain-looking-value-123' },
      redact: createRedact(['plain-looking-value-123']),
    });

    expect(redacted.error).toBe('push failed: ***');
  });

  it("masks each pass's prompt, which can hold issue text and check output", () => {
    const pass = {
      number: 1,
      reason: 'check-failed',
      startedAt: '2026-12-05T09:31:00.000Z',
      endedAt: null,
      ended: null,
      contextSize: null,
    } as const;
    const fakeToken = ['ghp', 'abcdefghij1234'].join('_');

    const redacted = redactRecord({
      record: {
        ...fakeRun(),
        passes: [{ ...pass, prompt: `FAIL: token plain-looking-value-123 and ${fakeToken}` }],
      },
      redact: createRedact(['plain-looking-value-123']),
    });

    expect(redacted.passes).toEqual([{ ...pass, prompt: 'FAIL: token *** and ***' }]);
  });

  it('leaves a record without secrets as it was', () => {
    expect(redactRecord({ record: fakeRun() })).toEqual(fakeRun());
  });
});
