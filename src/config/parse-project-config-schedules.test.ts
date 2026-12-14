import { parseProjectConfig } from './parse-project-config.ts';

describe('parseProjectConfig schedules', () => {
  it('has none by default', () => {
    expect(parseProjectConfig({}).schedules).toBeUndefined();
  });

  it('reads daily, weekly and cron chores', () => {
    const schedules = [
      { every: 'daily', brief: 'chores/deps.md' },
      { every: 'weekly', brief: 'chores/docs.md' },
      { every: '0 9 * * 1-5', brief: 'chores/lint.md' },
    ];

    expect(parseProjectConfig({ schedules }).schedules).toEqual(schedules);
  });

  it('refuses an every that is not daily, weekly or cron', () => {
    expect(() => parseProjectConfig({ schedules: [{ every: 'hourly', brief: 'a.md' }] })).toThrow(
      'schedules[0].every',
    );
  });

  it('refuses a missing brief, an unknown key, or a brief outside the repo', () => {
    expect(() => parseProjectConfig({ schedules: [{ every: 'daily' }] })).toThrow(
      'schedules[0].brief',
    );
    expect(() =>
      parseProjectConfig({ schedules: [{ every: 'daily', brief: 'a.md', x: 1 }] }),
    ).toThrow('unknown key "x"');
    expect(() => parseProjectConfig({ schedules: [{ every: 'daily', brief: '../a.md' }] })).toThrow(
      'schedules[0].brief',
    );
  });

  it('refuses two chores whose briefs share a name, since their branches would', () => {
    const schedules = [
      { every: 'daily', brief: 'a/lint.md' },
      { every: 'weekly', brief: 'b/lint.md' },
    ];

    expect(() => parseProjectConfig({ schedules })).toThrow('schedules[1].brief');
  });

  it('refuses a schedule that is not a list', () => {
    expect(() => parseProjectConfig({ schedules: 'daily' })).toThrow('schedules');
  });
});
