import { parseAgent, parseDuration } from '#/plan';
import type { FallbackDefaults } from '#/shared';
import { parseBoolean, parseString } from './parse-fields.ts';

const parseAgents = ({ file, value }: { file: string; value: unknown }) => {
  const label = `${file}: defaults.agents`;
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error(`${label} must be a list of agents, such as ["claude-code", "codex"]`);
  }
  const agents = value.map((agent: unknown) => parseAgent({ label, value: agent }));
  if (new Set(agents).size !== agents.length) {
    throw new Error(`${label} must name each agent once`);
  }
  return agents;
};

// The fallback chain's keys in defaults. Each left out when unset.
export const parseFallback = ({
  file,
  raw,
}: {
  file: string;
  raw: Readonly<Record<string, unknown>>;
}): FallbackDefaults => ({
  ...(raw.agents === undefined ? {} : { agents: parseAgents({ file, value: raw.agents }) }),
  ...(raw.fallbackAfter === undefined
    ? {}
    : {
        fallbackAfterMs: parseDuration(
          parseString({ file, path: 'defaults.fallbackAfter', value: raw.fallbackAfter }),
        ),
      }),
  ...(raw.fallbackOnBlocked === undefined
    ? {}
    : {
        fallbackOnBlocked: parseBoolean({
          file,
          path: 'defaults.fallbackOnBlocked',
          value: raw.fallbackOnBlocked,
        }),
      }),
});
