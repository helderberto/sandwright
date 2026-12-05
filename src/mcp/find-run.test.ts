import { fakeRun } from '#/test-support';
import { findRun } from './find-run.ts';

const record = fakeRun();
const readRuns = async () => [record];

describe('findRun', () => {
  it('finds the run with the id given', async () => {
    expect(await findRun({ id: record.id, readRuns })).toEqual({ record });
  });

  it('answers an unknown id with an error that points to list_runs', async () => {
    const found = await findRun({ id: 'sandwright-other-s2', readRuns });

    expect(found).toEqual({
      error: {
        content: [
          {
            type: 'text',
            text: 'No run with id sandwright-other-s2. Call list_runs to see the run ids.',
          },
        ],
        isError: true,
      },
    });
  });

  it('refuses an id that is not a run id, without reading the runs', async () => {
    const reader = vi.fn(readRuns);

    const found = await findRun({ id: '../../etc/passwd', readRuns: reader });

    expect(found).toMatchObject({ error: { isError: true } });
    expect(JSON.stringify(found)).toContain('not a run id');
    expect(reader).not.toHaveBeenCalled();
  });
});
