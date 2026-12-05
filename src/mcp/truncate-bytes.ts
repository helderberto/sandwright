// At most maxBytes of UTF-8, cut after the last whole line when there is one.
export const truncateBytes = ({ text, maxBytes }: { text: string; maxBytes: number }) => {
  const bytes = Buffer.from(text, 'utf8');
  if (bytes.length <= maxBytes) {
    return { text, truncated: false, totalBytes: bytes.length };
  }
  const cut = new TextDecoder('utf-8', { fatal: false })
    .decode(bytes.subarray(0, maxBytes))
    .replace(/�+$/, '');
  const lastNewline = cut.lastIndexOf('\n');
  return {
    text: lastNewline === -1 ? cut : cut.slice(0, lastNewline + 1),
    truncated: true,
    totalBytes: bytes.length,
  };
};
