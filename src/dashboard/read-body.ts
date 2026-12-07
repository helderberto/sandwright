type Chunks = AsyncIterator<Buffer>;

// Past the cap, the rest is read and dropped: closing the request early would drop the reply too.
const collect = async ({
  chunks,
  received,
  maxBytes,
}: {
  chunks: Chunks;
  received: Buffer | null;
  maxBytes: number;
}): Promise<Buffer | null> => {
  const next = await chunks.next();
  if (next.done === true) {
    return received;
  }
  const total = received === null ? null : Buffer.concat([received, next.value]);
  return collect({
    chunks,
    received: total !== null && total.length <= maxBytes ? total : null,
    maxBytes,
  });
};

// The body as text, or null when it passes maxBytes.
export const readBody = async ({
  req,
  maxBytes,
}: {
  req: AsyncIterable<Buffer>;
  maxBytes: number;
}) => {
  const body = await collect({
    chunks: req[Symbol.asyncIterator](),
    received: Buffer.alloc(0),
    maxBytes,
  });
  return body === null ? null : body.toString('utf8');
};
