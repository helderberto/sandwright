import { streamLogging } from './stream-logging.ts';

const job = { logPath: '/home/me/.local/state/sandwright/logs/fix-login.log' };
const timestamp = new Date('2026-12-05T09:30:00.000Z');

describe('streamLogging', () => {
  it("logs to the job's file", () => {
    expect(streamLogging({ job, trackActivity: vi.fn() })).toMatchObject({
      type: 'file',
      path: job.logPath,
    });
  });

  it('tracks each raw line the agent prints, with the step it names', () => {
    const trackActivity = vi.fn();
    const { onAgentStreamEvent } = streamLogging({ job, trackActivity });
    const line = JSON.stringify({
      type: 'assistant',
      message: { content: [{ type: 'tool_use', name: 'Bash', input: { command: 'npm test' } }] },
    });

    onAgentStreamEvent({ type: 'raw', line, iteration: 1, timestamp });
    onAgentStreamEvent({ type: 'raw', line: 'not json', iteration: 1, timestamp });
    onAgentStreamEvent({ type: 'text', message: 'Hi', iteration: 1, timestamp });

    expect(trackActivity.mock.calls).toEqual([['Running npm test'], [null]]);
  });

  it('hands each event to a reader, such as the context watch', () => {
    const read = vi.fn();
    const event = { type: 'text' as const, message: 'Hi', iteration: 1, timestamp };

    streamLogging({ job, trackActivity: vi.fn(), read }).onAgentStreamEvent(event);

    expect(read).toHaveBeenCalledWith(event);
  });
});
