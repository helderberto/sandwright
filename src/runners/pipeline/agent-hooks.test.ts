import { guardHooks } from '#/guards';
import { agentHooks } from './agent-hooks.ts';
import { lintHooks } from './lint-hook.ts';

describe('agentHooks', () => {
  it('guards risky tools and lints each edited file, when a check lints', () => {
    expect(agentHooks({ claudeHome: '/h', checks: ['npm run lint'] })).toEqual({
      ...guardHooks('/h'),
      ...lintHooks(['npm run lint']),
    });
  });

  it('only guards risky tools when no check lints', () => {
    expect(agentHooks({ claudeHome: '/h', checks: ['npm test'] })).toEqual(guardHooks('/h'));
  });
});
