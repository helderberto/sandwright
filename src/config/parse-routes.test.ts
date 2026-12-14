import { parseSettings } from './parse-settings.ts';
import { resolveSettings } from './resolve-settings.ts';

const FILE = 'config.json';

const resolved = (raw: Record<string, unknown>) =>
  resolveSettings({ machine: parseSettings({ file: FILE, raw }), project: undefined });

const refuses = (raw: Record<string, unknown>) => () => parseSettings({ file: FILE, raw });

describe('routes', () => {
  it('is empty by default, so every run keeps the default agent and model', () => {
    expect(resolved({}).routes).toEqual([]);
  });

  it('maps a label or a size to an agent and a model', () => {
    const { routes } = resolved({
      routes: [
        { label: 'docs', model: 'haiku' },
        { size: 'large', agent: 'codex', model: 'gpt-x' },
      ],
    });
    expect(routes).toEqual([
      { label: 'docs', model: 'haiku' },
      { size: 'large', agent: 'codex', model: 'gpt-x' },
    ]);
  });

  it('refuses what is no list of objects', () => {
    expect(refuses({ routes: 'docs' })).toThrow(/routes must be a list/);
    expect(refuses({ routes: ['docs'] })).toThrow(/routes\[0\] must be an object/);
  });

  it('refuses a route that matches nothing', () => {
    expect(refuses({ routes: [{ model: 'haiku' }] })).toThrow(
      /routes\[0\] needs a label or a size/,
    );
  });

  it('refuses a route that picks nothing', () => {
    expect(refuses({ routes: [{ label: 'docs' }] })).toThrow(
      /routes\[0\] needs an agent or a model/,
    );
  });

  it('refuses an unknown agent', () => {
    expect(refuses({ routes: [{ label: 'docs', agent: 'nope' }] })).toThrow(
      /routes\[0\].agent must be one of/,
    );
  });

  it('refuses an unknown key', () => {
    expect(refuses({ routes: [{ label: 'docs', model: 'm', speed: 1 }] })).toThrow(
      /unknown key "speed"/,
    );
  });
});

describe('escalate', () => {
  it('is empty by default', () => {
    expect(resolved({}).escalate).toEqual([]);
  });

  it('lists the next agent or model for each failed pass', () => {
    const { escalate } = resolved({ escalate: [{ model: 'sonnet' }, { agent: 'codex' }] });
    expect(escalate).toEqual([{ model: 'sonnet' }, { agent: 'codex' }]);
  });

  it('refuses a step that picks nothing', () => {
    expect(refuses({ escalate: [{}] })).toThrow(/escalate\[0\] needs an agent or a model/);
  });
});
