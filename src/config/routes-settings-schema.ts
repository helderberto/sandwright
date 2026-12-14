import { DEFAULT_SETTINGS } from '#/shared';
import { parseEscalate, parseRoutes } from './parse-routes.ts';
import type { SettingDef } from './settings-schema.ts';

export const ROUTES_SETTINGS: readonly SettingDef[] = [
  {
    key: 'routes',
    kind: 'routes',
    default: DEFAULT_SETTINGS.routes,
    description:
      'Which agent and model an issue runs on: each route has a `label` or a `size` (the label `size:<size>`), and an `agent`, a `model` or both. The first route an issue matches wins. Unset keeps the default. See [Choose the agent and model](./configuration.md#choose-the-agent-and-model-per-run)',
    parse: parseRoutes,
  },
  {
    key: 'escalate',
    kind: 'routes',
    default: DEFAULT_SETTINGS.escalate,
    description: 'After a failed pass, the next pass takes the next `{ agent, model }` in the list',
    parse: parseEscalate,
  },
];
