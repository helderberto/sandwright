import { Readable } from 'node:stream';
import { readBody } from './read-body.ts';

const stream = (parts: readonly string[]) => Readable.from(parts.map((part) => Buffer.from(part)));

describe('readBody', () => {
  it('reads the body as text, across chunks', async () => {
    await expect(readBody({ req: stream(['{"rea', 'son":"é"}']), maxBytes: 64 })).resolves.toBe(
      '{"reason":"é"}',
    );
  });

  it('reads a body right at the cap', async () => {
    await expect(readBody({ req: stream(['abcd']), maxBytes: 4 })).resolves.toBe('abcd');
  });

  it('gives null for a body past the cap, and reads the rest to the end', async () => {
    const req = stream(['abc', 'de', 'fgh']);

    await expect(readBody({ req, maxBytes: 4 })).resolves.toBeNull();
    expect(req.readableEnded).toBe(true);
  });
});
