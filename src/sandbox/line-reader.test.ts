import { createLineReader } from './line-reader.ts';

const collect = () => {
  const lines: string[] = [];
  const text: string[] = [];
  const reader = createLineReader({
    onText: (chunk) => text.push(chunk),
    onLine: (line) => lines.push(line),
  });
  return { reader, lines, text };
};

describe('createLineReader', () => {
  it('splits only on \\n, keeping U+2028, U+2029 and lone \\r inside the line', () => {
    const { reader, lines } = collect();
    reader.push(Buffer.from('{"a":"x y z\rw"}\n{"b":1}\n'));
    expect(lines).toEqual(['{"a":"x y z\rw"}', '{"b":1}']);
  });

  it('drops one trailing \\r before \\n', () => {
    const { reader, lines } = collect();
    reader.push(Buffer.from('one\r\ntwo\r\r\n'));
    expect(lines).toEqual(['one', 'two\r']);
  });

  it('joins a multi-byte character split across chunks', () => {
    const { reader, lines, text } = collect();
    const bytes = Buffer.from('café \u{1F600}\n');
    reader.push(bytes.subarray(0, 4));
    reader.push(bytes.subarray(4, 8));
    reader.push(bytes.subarray(8));
    expect(lines).toEqual(['café \u{1F600}']);
    expect(text.join('')).toBe('café \u{1F600}\n');
  });

  it('flushes a final line without newline on end', () => {
    const { reader, lines } = collect();
    reader.push(Buffer.from('a\nlast'));
    expect(lines).toEqual(['a']);
    reader.end();
    expect(lines).toEqual(['a', 'last']);
  });

  it('emits nothing on end after a trailing newline', () => {
    const { reader, lines } = collect();
    reader.push(Buffer.from('a\n'));
    reader.end();
    expect(lines).toEqual(['a']);
  });
});
