import { projectConfig } from '#/test-support';
import { agentsOf } from './agents-of.ts';
import { deps } from './run-doctor-fixtures.ts';
import type { MachineLoad } from './types.ts';

const machine: MachineLoad = { found: true, config: { defaults: {} }, error: null };

const bins = async (project: ReturnType<typeof projectConfig>) =>
  (
    await agentsOf({ deps: deps({ loadProjectConfig: async () => project }), repo: '/r', machine })
  ).map(({ agent }) => agent.cli.bin);

describe('agentsOf', () => {
  it('is the default agent alone with no routes or escalation', async () => {
    expect(await bins(projectConfig())).toEqual(['claude']);
  });

  it('adds each route and escalation step, once', async () => {
    const settings = {
      routes: [
        { label: 'docs', agent: 'codex' },
        { size: 'xl', agent: 'codex' },
      ],
      escalate: [{ agent: 'codex' }],
    };

    expect(await bins(projectConfig({ settings }))).toEqual(['claude', 'codex']);
  });

  it('adds a reviewer on another agent, unless review is off', async () => {
    const reviewAgent = 'codex' as const;

    expect(await bins(projectConfig({ defaults: { reviewAgent } }))).toEqual(['claude', 'codex']);
    expect(await bins(projectConfig({ defaults: { reviewAgent, review: false } }))).toEqual([
      'claude',
    ]);
  });
});
