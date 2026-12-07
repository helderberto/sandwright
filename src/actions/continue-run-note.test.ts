import { continueDeps as deps, runRecord } from '#/test-support';
import { NOTE_CAP } from './constants.ts';
import { continueRun } from './continue-run.ts';

const id = runRecord().id;

describe('continueRun with a note', () => {
  it('stores the note on the record, with its time, before the next pass reads it', async () => {
    const record = runRecord({ status: 'incomplete' });
    const fakes = deps({ record });

    const result = await continueRun({ runId: id, note: '  The fixture is stale.\n' }, fakes);

    expect(fakes.writeRecord).toHaveBeenCalledWith({
      ...record,
      note: { text: 'The fixture is stale.', addedAt: '2026-12-05T11:02:03.000Z' },
    });
    expect(fakes.writeRecord.mock.invocationCallOrder[0]).toBeLessThan(
      fakes.spawnRun.mock.invocationCallOrder[0] ?? 0,
    );
    expect(result).toMatchObject({ ok: true, message: expect.stringContaining('with your note') });
  });

  it('stores who wrote a note taken from a reply on the issue', async () => {
    const record = runRecord({ status: 'blocked' });
    const fakes = deps({ record });

    await continueRun({ runId: id, note: 'Use blue.', from: 'ana' }, fakes);

    expect(fakes.writeRecord).toHaveBeenCalledWith({
      ...record,
      note: { text: 'Use blue.', addedAt: '2026-12-05T11:02:03.000Z', from: 'ana' },
    });
  });

  it('leaves the record as it was without a note', async () => {
    const fakes = deps();

    await continueRun({ runId: id }, fakes);

    expect(fakes.writeRecord).not.toHaveBeenCalled();
  });

  it.each(['', '  \n'])('refuses an empty note %j', async (note) => {
    const fakes = deps();

    expect(await continueRun({ runId: id, note }, fakes)).toEqual({
      ok: false,
      reason: 'The note is empty. Leave out --note to continue without one.',
    });
    expect(fakes.writeRecord).not.toHaveBeenCalled();
    expect(fakes.spawnRun).not.toHaveBeenCalled();
  });

  it('refuses a note over the cap', async () => {
    const fakes = deps();

    expect(await continueRun({ runId: id, note: 'a'.repeat(NOTE_CAP + 1) }, fakes)).toEqual({
      ok: false,
      reason: `The note has ${NOTE_CAP + 1} characters, over the cap of ${NOTE_CAP}. Shorten it.`,
    });
    expect(fakes.spawnRun).not.toHaveBeenCalled();
  });

  it('takes a note right at the cap', async () => {
    const fakes = deps();

    expect(await continueRun({ runId: id, note: 'a'.repeat(NOTE_CAP) }, fakes)).toMatchObject({
      ok: true,
    });
  });

  it("doesn't store a note for a run it refuses", async () => {
    const fakes = deps({ record: runRecord({ status: 'running' }) });

    await continueRun({ runId: id, note: 'The fixture is stale.' }, fakes);

    expect(fakes.writeRecord).not.toHaveBeenCalled();
  });
});
