import type { Job } from '#/shared';
import { areaHold } from './area-hold.ts';

const withIssue = (number: number, areas?: readonly string[]) => ({
  job: {
    issue: { number, title: `Issue ${number}`, ...(areas === undefined ? {} : { areas }) },
  } as Job,
});
const brief = { job: { issue: null } as Job };

describe('areaHold', () => {
  it('holds an issue while a running issue shares its area', () => {
    expect(areaHold(withIssue(120, ['dashboard']), [withIssue(119, ['dashboard'])])).toEqual({
      area: 'dashboard',
      holder: 119,
    });
  });

  it('lets an issue from another area run', () => {
    expect(areaHold(withIssue(121, ['hooks']), [withIssue(119, ['dashboard'])])).toBeNull();
  });

  it('never holds an issue without an area, a brief, or beside one', () => {
    expect(areaHold(withIssue(122), [withIssue(119, ['dashboard'])])).toBeNull();
    expect(areaHold(brief, [withIssue(119, ['dashboard'])])).toBeNull();
    expect(areaHold(withIssue(120, ['dashboard']), [brief, withIssue(118)])).toBeNull();
  });
});
