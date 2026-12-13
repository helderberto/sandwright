import type { MachineConfig } from '#/config';
import { fetchBaseChecks } from '#/issues';
import type { Job } from '#/shared';
import { machinePreflight } from './machine-preflight.ts';
import { preflightBatch } from './preflight-batch.ts';

vi.mock('#/issues', () => ({ fetchBaseChecks: vi.fn(async () => ({ state: 'green' })) }));
vi.mock('./preflight-batch.ts', () => ({ preflightBatch: vi.fn(async () => ({ passed: true })) }));

const gh = vi.fn();
const run = { secrets: {}, git: vi.fn(), gh, signal: new AbortController().signal };
const machine = { maxChecks: 2 } as MachineConfig;
const jobs = [{ name: 'a' } as Job];

describe('machinePreflight', () => {
  it("checks in the machine's check slots, shared with other processes", async () => {
    const batch = { jobs, stamp: '1', skip: false };

    await machinePreflight({ batch, run, machine })?.();

    expect(preflightBatch).toHaveBeenCalledWith({
      batch,
      run: expect.objectContaining({
        slots: { dir: expect.stringContaining('check-slots'), max: 2 },
        share: expect.any(Function),
      }),
    });
  });

  it('reads the base commit CI result with gh, on the host', async () => {
    await machinePreflight({ batch: { jobs, stamp: '1', skip: false }, run, machine })?.();

    const given = vi.mocked(preflightBatch).mock.calls.at(-1)?.[0].run;
    await expect(given?.ci('abc')).resolves.toEqual({ state: 'green' });
    expect(fetchBaseChecks).toHaveBeenCalledWith({ gh, sha: 'abc', ignore: [] });
  });

  it('leaves the checks the project ignores out of the CI result', async () => {
    await machinePreflight({
      batch: { jobs, stamp: '1', skip: false },
      run,
      machine,
      ignoreChecks: ['deploy'],
    })?.();

    const given = vi.mocked(preflightBatch).mock.calls.at(-1)?.[0].run;
    await given?.ci('abc');
    expect(fetchBaseChecks).toHaveBeenLastCalledWith({ gh, sha: 'abc', ignore: ['deploy'] });
  });

  it('has nothing to check with --skip-preflight or no jobs', () => {
    expect(machinePreflight({ batch: { jobs, stamp: '1', skip: true }, run, machine })).toBeNull();
    expect(
      machinePreflight({ batch: { jobs: [], stamp: '1', skip: false }, run, machine }),
    ).toBeNull();
  });
});
