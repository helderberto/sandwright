import { codex, type AgentEvent } from '#/agents';
import { failureWatch } from './failure-watch.ts';

const raw = (event: object): AgentEvent => ({
  type: 'raw',
  line: JSON.stringify(event),
  iteration: 1,
  timestamp: new Date(),
});

describe('failureWatch', () => {
  it('holds the last failure the stream reports', () => {
    const watch = failureWatch(codex.parseLine);
    watch.read(raw({ type: 'error', message: 'first' }));
    watch.read(raw({ type: 'turn.failed', error: { message: 'second' } }));

    expect(watch.message()).toBe('second');
  });

  it('is null when no line fails', () => {
    const watch = failureWatch(codex.parseLine);
    watch.read(raw({ type: 'turn.started' }));
    watch.read({ type: 'text', message: 'Hi', iteration: 1, timestamp: new Date() });

    expect(watch.message()).toBeNull();
  });
});
