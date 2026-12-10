import type { Exec } from '#/exec';
import { DEFAULT_LABEL_NAMES } from './constants.ts';
import { ensureLabel } from './ensure-label.ts';

describe('ensureLabel', () => {
  it("creates the role's label under its mapped name, and returns the name", async () => {
    const gh = vi.fn<Exec>(async () => '');

    const name = await ensureLabel({
      gh,
      names: { ...DEFAULT_LABEL_NAMES, health: 'ops' },
      role: 'health',
    });

    expect(name).toBe('ops');
    expect(gh).toHaveBeenCalledWith([
      'label',
      'create',
      'ops',
      '--force',
      '--color',
      '000000',
      '--description',
      'sandwright paused this project after repeated failures; close to resume',
    ]);
  });
});
