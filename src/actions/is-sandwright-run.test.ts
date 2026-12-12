import { isSandwrightRun } from './is-sandwright-run.ts';

describe('isSandwrightRun', () => {
  it.each([
    ['node /Users/me/code/sandwright/bin/sandwright.js run --issues 42'],
    ['node /usr/local/bin/sandwright run'],
    ['/opt/node/bin/node src/cli.ts run fix.md'],
    ['node /Users/me/code/sandwright/bin/sandwright.js watch'],
  ])('knows %s', (command) => {
    expect(isSandwrightRun(command)).toBe(true);
  });

  it.each([
    [''],
    ['node /usr/local/bin/sandwright dashboard'],
    ['node /usr/local/bin/sandwright dashboard --port 4480 --watch'],
    ['vim notes.txt'],
    ['node /home/me/sandwright-fork/server.js run'],
  ])('rejects %s', (command) => {
    expect(isSandwrightRun(command)).toBe(false);
  });
});
