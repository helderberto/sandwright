import { makeRun } from '#/test-support';
import { render } from '@/test-support/render';

import { ProjectSidebar, WIDE_QUERY } from './project-sidebar';

const MACHINE = {
  maxAgents: 4,
  defaults: {},
  watches: [],
  usage: null,
  queues: [],
  projects: [],
  batchQueues: [],
};

const renderSidebar = (repos: readonly string[]) => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query === WIDE_QUERY,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
  window.localStorage.clear();
  render(
    <ProjectSidebar
      runs={repos.map((repo, index) => makeRun({ id: `r${index}`, repo }))}
      rail={{
        machine: MACHINE,
        readyIssues: {},
        collapsed: false,
        toggle: vi.fn(),
        pins: [],
        togglePin: vi.fn(),
      }}
      writers={{ onAct: null, onResolve: null }}
      value={null}
      now={Date.parse('2026-01-10T12:00:00.000Z')}
      timeZone="UTC"
      onView={vi.fn()}
    />,
  );
};

describe('ProjectSidebar rail memory', () => {
  it('remembers the rail was shown, so the loading page leaves room for it', () => {
    renderSidebar(['/code/corpore', '/code/web']);

    expect(window.localStorage.getItem('sandwright:rail-seen')).toBe('true');
  });

  it('remembers it was not shown with a single project', () => {
    renderSidebar(['/code/corpore']);

    expect(window.localStorage.getItem('sandwright:rail-seen')).toBe('false');
  });
});
