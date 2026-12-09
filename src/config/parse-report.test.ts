import { parseMachineConfig } from './parse-config.ts';

describe('report in the machine file', () => {
  it('reads the time of day', () => {
    expect(parseMachineConfig({ report: { at: '08:00' } }).report).toEqual({ at: '08:00' });
    expect(parseMachineConfig({ report: { at: '7:30' } }).report).toEqual({ at: '7:30' });
  });

  it('has no report without the key', () => {
    expect(parseMachineConfig({}).report).toBeUndefined();
  });

  it('refuses a time that is not HH:MM', () => {
    expect(() => parseMachineConfig({ report: { at: '8am' } })).toThrow(/report\.at/);
    expect(() => parseMachineConfig({ report: { at: '25:00' } })).toThrow(/report\.at/);
    expect(() => parseMachineConfig({ report: {} })).toThrow(/report\.at/);
  });

  it('refuses unknown keys', () => {
    expect(() => parseMachineConfig({ report: { at: '08:00', cc: 1 } })).toThrow(/unknown key/);
  });
});
