import { OFFLINE_TITLE, offlinePageHtml, startCommand } from './offline-page';

describe('startCommand', () => {
  it.each([
    ['localhost', '4477', 'sandwright dashboard'],
    ['127.0.0.1', '', 'sandwright dashboard'],
    ['localhost', '4480', 'sandwright dashboard --port 4480'],
    ['192.168.1.20', '4477', 'sandwright dashboard --lan'],
    ['192.168.1.20', '5000', 'sandwright dashboard --port 5000 --lan'],
  ])('for %s:%s runs %s', (hostname, port, expected) => {
    expect(startCommand({ hostname, port })).toBe(expected);
  });
});

describe('offlinePageHtml', () => {
  it('names the problem in the one heading', () => {
    expect(offlinePageHtml).toContain(`<h1>${OFFLINE_TITLE}</h1>`);
  });

  it.each([
    'sandwright dashboard',
    'sandwright service install',
    'systemctl --user restart sandwright.service',
    'launchctl kickstart -k gui/$(id -u)/dev.sandwright.agent',
    'sandwright status',
    'sandwright doctor',
    '~/.local/state/sandwright/logs/service.log',
  ])('shows %s', (command) => {
    expect(offlinePageHtml).toContain(command);
  });

  it('polls the health endpoint and offers a manual reload', () => {
    expect(offlinePageHtml).toContain('/api/health');
    expect(offlinePageHtml).toContain('Retrying');
    expect(offlinePageHtml).toContain('Reload now');
  });

  it('copies each command with a labelled button', () => {
    expect(offlinePageHtml).toContain('aria-label="Copy command: sandwright dashboard"');
  });

  it('uses the dashboard dark palette and fetches nothing else', () => {
    expect(offlinePageHtml).toContain('#0f0e0b');
    expect(offlinePageHtml).toContain('#e8c872');
    expect(offlinePageHtml).not.toMatch(/<link|src="http|url\(http/);
  });

  it('fills the start command from the page address', () => {
    expect(offlinePageHtml).toContain('data-start');
    expect(offlinePageHtml).toContain('location');
  });
});
