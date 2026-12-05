import { keepAwakeFor } from './keep-awake-for.ts';

describe('keepAwakeFor', () => {
  it('keeps the machine awake by default', () => {
    expect(keepAwakeFor({ cli: null, machine: undefined })).toBe(true);
  });

  it('follows the machine config', () => {
    expect(keepAwakeFor({ cli: null, machine: false })).toBe(false);
  });

  it('lets --no-keep-awake beat the config', () => {
    expect(keepAwakeFor({ cli: false, machine: true })).toBe(false);
  });
});
