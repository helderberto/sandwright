import { claudeCode, type AgentEvent } from '#/agents';
import { capWatch } from './cap-watch.ts';

const raw = (event: object): AgentEvent => ({
  type: 'raw',
  line: JSON.stringify(event),
  iteration: 1,
  timestamp: new Date(),
});

describe('capWatch', () => {
  it('holds the cap the stream reports', () => {
    const watch = capWatch(claudeCode.parseLine);
    watch.read(raw({ type: 'result', subtype: 'error_max_turns' }));

    expect(watch.hit()).toEqual({ cap: 'agent.maxTurns', iteration: 1 });
  });

  it('is null when no line hits a cap', () => {
    const watch = capWatch(claudeCode.parseLine);
    watch.read(raw({ type: 'result', subtype: 'success' }));
    watch.read({ type: 'text', message: 'Hi', iteration: 1, timestamp: new Date() });

    expect(watch.hit()).toBeNull();
  });
});
