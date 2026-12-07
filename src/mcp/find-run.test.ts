import { shortRunId } from '#/shared';
import { fakeRun } from '#/test-support';
import { findRun } from './find-run.ts';

const record = fakeRun();
const other = fakeRun({ id: 'sandwright-fix-logout-s1' });
const readRuns = async () => [record, other];

describe('findRun', () => {
  it('finds the run with the id given', async () => {
    expect(await findRun({ id: record.id, readRuns })).toEqual({ record });
  });

  it('finds a run by its short id', async () => {
    expect(await findRun({ id: shortRunId(other.id), readRuns })).toEqual({ record: other });
  });

  it('finds a run by a prefix that matches one run', async () => {
    expect(await findRun({ id: 'sandwright-fix-logo', readRuns })).toEqual({ record: other });
  });

  it('answers an ambiguous prefix with the runs it matches', async () => {
    const found = await findRun({ id: 'sandwright-fix-log', readRuns });

    expect(found).toEqual({
      error: {
        content: [
          {
            type: 'text',
            text: `sandwright-fix-log matches 2 runs: ${shortRunId(record.id)} ${record.id}, ${shortRunId(other.id)} ${other.id}. Give more of the id.`,
          },
        ],
        isError: true,
      },
    });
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
