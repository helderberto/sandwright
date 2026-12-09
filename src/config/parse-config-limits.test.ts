import { parseMachineConfig } from './parse-config.ts';
import { parseProjectConfig } from './parse-project-config.ts';

describe('cpuQuota and memoryMax in either config', () => {
  it.each([
    ['4G', 4096],
    ['512M', 512],
    ['1g', 1024],
  ])('reads memoryMax %j as megabytes', (memoryMax, memoryMb) => {
    expect(parseMachineConfig({ defaults: { memoryMax } }).defaults.memoryMb).toBe(memoryMb);
    expect(parseProjectConfig({ defaults: { memoryMax } }).defaults.memoryMb).toBe(memoryMb);
  });

  it('reads cpuQuota as a percent of one core', () => {
    expect(parseMachineConfig({ defaults: { cpuQuota: 200 } }).defaults.cpuQuota).toBe(200);
    expect(parseProjectConfig({ defaults: { cpuQuota: 50 } }).defaults.cpuQuota).toBe(50);
  });

  it.each([4096, '4', '4 GB', '0G', '-1G', 'G'])('refuses memoryMax %j', (memoryMax) => {
    expect(() => parseMachineConfig({ defaults: { memoryMax } })).toThrow(
      'config.json: defaults.memoryMax must be a size such as 512M or 4G',
    );
  });

  it.each([0, -5, '200'])('refuses cpuQuota %j', (cpuQuota) => {
    expect(() => parseMachineConfig({ defaults: { cpuQuota } })).toThrow(
      'defaults.cpuQuota must be a number above 0',
    );
  });

  it('sets neither by default', () => {
    expect(parseMachineConfig({ defaults: {} }).defaults).toEqual({});
  });
});
