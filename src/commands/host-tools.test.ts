import { readRunRecords } from '#/run-state';
import { MACHINE_PATHS } from './constants.ts';
import { hostTools } from './host-tools.ts';

vi.mock('#/run-state', () => ({ readRunRecords: vi.fn(async () => []) }));

describe('hostTools', () => {
  it('reads run records from the machine runs folder', async () => {
    await hostTools('/w/repo').records();

    expect(readRunRecords).toHaveBeenCalledWith({ dir: MACHINE_PATHS.runsDir });
  });
});
