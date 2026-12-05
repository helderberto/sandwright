import { logLines } from './log-lines.ts';

describe('logLines', () => {
  it('keeps the last lines, without the empty one after the final newline', () => {
    expect(logLines({ text: 'a\nb\nc\n', count: 2, partial: false })).toEqual(['b', 'c']);
  });

  it('returns every line when there are fewer than asked', () => {
    expect(logLines({ text: 'a\r\nb', count: 10, partial: false })).toEqual(['a', 'b']);
  });

  it('drops the cut first line of a partial tail', () => {
    expect(logLines({ text: 'ut line\nb\nc', count: 10, partial: true })).toEqual(['b', 'c']);
  });

  it('masks secrets in each line', () => {
    expect(logLines({ text: 'token sk-ant-abc123\nok', count: 10, partial: false })).toEqual([
      'token ***',
      'ok',
    ]);
  });

  it('masks the secret values given, whatever their shape', () => {
    expect(
      logLines({
        text: 'push with plain-looking-value-123\nok',
        count: 10,
        partial: false,
        secrets: ['plain-looking-value-123'],
      }),
    ).toEqual(['push with ***', 'ok']);
  });

  it('returns nothing for an empty log', () => {
    expect(logLines({ text: '', count: 10, partial: false })).toEqual([]);
  });
});
