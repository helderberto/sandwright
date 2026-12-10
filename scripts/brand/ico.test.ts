import { buildIco } from './ico.ts';

describe('buildIco', () => {
  const png = (size: number) => ({ size, png: Buffer.from(`png-${size}`) });

  it('writes the header, one entry per image and the images', () => {
    const ico = buildIco([png(16), png(48)]);
    expect(ico.readUInt16LE(2)).toBe(1);
    expect(ico.readUInt16LE(4)).toBe(2);
    expect(ico.readUInt8(6)).toBe(16);
    expect(ico.readUInt8(22)).toBe(48);
    expect(ico.readUInt32LE(18)).toBe(6 + 32);
    expect(ico.readUInt32LE(34)).toBe(6 + 32 + 'png-16'.length);
    expect(ico.subarray(6 + 32).toString()).toBe('png-16png-48');
  });
});
