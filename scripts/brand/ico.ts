export interface IcoImage {
  readonly size: number;
  readonly png: Buffer;
}

// An .ico whose entries are PNGs, which every current browser reads.
export const buildIco = (images: readonly IcoImage[]): Buffer => {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const firstOffset = 6 + 16 * images.length;
  const entries = images.map((image, index) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(image.size >= 256 ? 0 : image.size, 0);
    entry.writeUInt8(image.size >= 256 ? 0 : image.size, 1);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(image.png.length, 8);
    const offset =
      firstOffset + images.slice(0, index).reduce((sum, previous) => sum + previous.png.length, 0);
    entry.writeUInt32LE(offset, 12);
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images.map((image) => image.png)]);
};
