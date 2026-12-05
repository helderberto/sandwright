import { UNTRUSTED_NOTICE } from './constants.ts';
import { fakeMcpDeps, fakeRun } from '#/test-support';
import { getRun } from './get-run.ts';

const record = fakeRun({
  brief: 'Fix the login. Token: sk-ant-abcdefghij',
  status: 'failed',
  error: 'Budget exceeded',
});

const deps = fakeMcpDeps({ readRuns: async () => [record] });

describe('getRun', () => {
  it('returns the whole record, masked, fenced as untrusted', async () => {
    const result = await getRun({ input: { id: record.id }, deps });

    const masked = { ...record, brief: 'Fix the login. Token: ***' };
    expect(result.structuredContent).toEqual({ run: masked, notice: UNTRUSTED_NOTICE });
    expect(result.content[0]?.text).toContain(UNTRUSTED_NOTICE);
    expect(result.content[0]?.text).toContain(JSON.stringify(masked, null, 2));
    expect(JSON.stringify(result)).not.toContain('sk-ant-abcdefghij');
  });

  it("masks the secret values of the run's repo", async () => {
    const result = await getRun({
      input: { id: record.id },
      deps: fakeMcpDeps({
        readRuns: async () => [{ ...record, error: 'push failed: plain-looking-value-123' }],
        readSecrets: () => ['plain-looking-value-123'],
      }),
    });

    expect(JSON.stringify(result)).not.toContain('plain-looking-value-123');
  });

  it('answers an unknown id with an error', async () => {
    const result = await getRun({ input: { id: 'nope' }, deps });

    expect(result).toMatchObject({ isError: true });
  });
});
