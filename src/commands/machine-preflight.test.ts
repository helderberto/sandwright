import type { MachineConfig } from '#/config';
import type { Job } from '#/shared';
import { machinePreflight } from './machine-preflight.ts';
import { preflightBatch } from './preflight-batch.ts';

vi.mock('./preflight-batch.ts', () => ({ preflightBatch: vi.fn(async () => ({ passed: true })) }));

const run = { secrets: {}, git: vi.fn(), signal: new AbortController().signal };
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

  it('has nothing to check with --skip-preflight or no jobs', () => {
    expect(machinePreflight({ batch: { jobs, stamp: '1', skip: true }, run, machine })).toBeNull();
    expect(
      machinePreflight({ batch: { jobs: [], stamp: '1', skip: false }, run, machine }),
    ).toBeNull();
  });
});
