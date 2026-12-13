import { activityOf, contextSizeOf, costOf, failureOf } from './opencode-line.ts';

// Lines as `opencode run --format json` writes them: one JSON object per event, with the
// type, a timestamp, the sessionID and the part. Shapes from the 2.x CLI source:
// https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts
const event = (type: string, rest: object) =>
  JSON.stringify({ type, timestamp: 1, sessionID: 'ses_1', ...rest });

const tool = (name: string, input: object) =>
  event('tool_use', {
    part: {
      partID: 'p1',
      sessionID: 'ses_1',
      messageID: 'msg_1',
      type: 'tool',
      id: 'call_1',
      tool: name,
      state: { status: 'completed', input, output: 'ok', title: name, metadata: {}, time: {} },
    },
  });

const text = (value: string) =>
  event('text', { part: { id: 'p2', messageID: 'msg_1', type: 'text', text: value, time: {} } });

const stepFinish = (rest: object) =>
  event('step_finish', {
    part: { id: 'p3', messageID: 'msg_1', type: 'step-finish', reason: 'stop', ...rest },
  });

describe('activityOf', () => {
  it('says what a tool call did, from the tool and its input', () => {
    expect(activityOf(tool('shell', { command: 'pnpm test\nnext' }))).toBe('Running pnpm test');
    expect(activityOf(tool('edit', { path: 'src/a.ts', oldString: 'a', newString: 'b' }))).toBe(
      'Editing src/a.ts',
    );
    expect(activityOf(tool('write', { path: 'src/b.ts', content: 'x' }))).toBe('Editing src/b.ts');
    expect(activityOf(tool('read', { path: 'src/c.ts' }))).toBe('Reading src/c.ts');
    expect(activityOf(tool('grep', { pattern: 'needle' }))).toBe('Searching needle');
    expect(activityOf(tool('glob', { pattern: '**/*.ts' }))).toBe('Searching **/*.ts');
    expect(activityOf(tool('webfetch', { url: 'https://a.test' }))).toBe('Fetching https://a.test');
  });

  it('names a tool it has no wording for', () => {
    expect(activityOf(tool('subagent', { agent: 'x' }))).toBe('Using subagent');
  });

  it('reads the first line of what the agent says', () => {
    expect(activityOf(text('\nAll checks pass.\nMore.'))).toBe('All checks pass.');
  });

  it('masks a secret and cuts a long step', () => {
    const key = ['sk', 'live', 'f'.repeat(24)].join('_');

    expect(activityOf(tool('shell', { command: `curl -H ${key}` }))).not.toContain(key);
    expect(activityOf(tool('shell', { command: 'x'.repeat(300) }))?.length).toBe(120);
  });

  it('says nothing for a line it does not read', () => {
    expect(activityOf('not json')).toBeNull();
    expect(activityOf('[]')).toBeNull();
    expect(activityOf(event('step_start', { part: { type: 'step-start' } }))).toBeNull();
    expect(activityOf(text('   '))).toBeNull();
  });
});

describe('contextSizeOf', () => {
  it('sums the input a finished step used, cached tokens included', () => {
    const line = stepFinish({
      tokens: { input: 100, output: 20, reasoning: 5, cache: { read: 700, write: 200 } },
    });

    expect(contextSizeOf(line)).toBe(1000);
  });

  it('is null without token counts, and for other lines', () => {
    expect(contextSizeOf(stepFinish({}))).toBeNull();
    expect(contextSizeOf(text('x'))).toBeNull();
    expect(contextSizeOf('nope')).toBeNull();
  });
});

describe('costOf', () => {
  it('is the cost of a finished step in dollars', () => {
    expect(costOf(stepFinish({ cost: 0.0123 }))).toBe(0.0123);
    expect(costOf(stepFinish({ cost: 0 }))).toBe(0);
  });

  it('is null when the step reports none, and for other lines', () => {
    expect(costOf(stepFinish({}))).toBeNull();
    expect(costOf(stepFinish({ cost: '1' }))).toBeNull();
    expect(costOf(text('x'))).toBeNull();
  });
});

describe('failureOf', () => {
  it('is the message of an error event', () => {
    const line = event('error', { error: { type: 'unknown', message: 'Insufficient balance' } });

    expect(failureOf(line)).toBe('Insufficient balance');
  });

  it('still says it failed when the error has no message', () => {
    expect(failureOf(event('error', { error: {} }))).toBe('OpenCode reported an error');
  });

  it('is null for every other line', () => {
    expect(failureOf(text('x'))).toBeNull();
    expect(failureOf('nope')).toBeNull();
  });
});
