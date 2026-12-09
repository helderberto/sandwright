import type { Job } from '#/shared';
import { chosenSandbox } from './choose-sandbox.ts';
import type { AskRequest, Sandbox, SandboxSpec } from './sandbox-types.ts';

const fake = (): Sandbox => ({
  create: vi.fn(async () => ({}) as never),
  ask: vi.fn(async () => 'asked'),
});

const jobOn = (sandbox: string) => ({ sandbox }) as unknown as Job;

describe('chosenSandbox', () => {
  it("creates in sandwright's own sandbox for the sandwright kind", async () => {
    const own = fake();
    const other = fake();
    const spec: SandboxSpec = { job: jobOn('sandwright'), secrets: {} };

    await chosenSandbox({ own, other }).create(spec);

    expect(own.create).toHaveBeenCalledWith(spec);
    expect(other.create).not.toHaveBeenCalled();
  });

  it.each(['bwrap', 'seatbelt'])('creates in the other sandbox for %s', async (kind) => {
    const own = fake();
    const other = fake();

    await chosenSandbox({ own, other }).create({ job: jobOn(kind), secrets: {} });

    expect(other.create).toHaveBeenCalled();
    expect(own.create).not.toHaveBeenCalled();
  });

  it('asks in the sandbox the job names', async () => {
    const own = fake();
    const other = fake();
    const request = { job: jobOn('sandwright') } as unknown as AskRequest;

    await expect(chosenSandbox({ own, other }).ask(request)).resolves.toBe('asked');
    expect(own.ask).toHaveBeenCalledWith(request);
  });
});
