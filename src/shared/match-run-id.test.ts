import { matchRunId } from './match-run-id.ts';
import { shortRunId } from './short-run-id.ts';

const login = { id: 'sandwright-fix-login-20261205-0930' };
const logout = { id: 'sandwright-fix-logout-20261205-0930' };
const records = [login, logout];

describe('matchRunId', () => {
  it('finds a run by its full id', () => {
    expect(matchRunId({ records, id: login.id })).toEqual([login]);
  });

  it('prefers a full id over a longer id it prefixes', () => {
    const short = { id: 'sandwright-a' };
    const long = { id: 'sandwright-ab' };

    expect(matchRunId({ records: [long, short], id: short.id })).toEqual([short]);
  });

  it('finds a run by its short id', () => {
    expect(matchRunId({ records, id: shortRunId(logout.id) })).toEqual([logout]);
  });

  it('finds a run by a prefix of its short id', () => {
    const prefix = shortRunId(login.id).slice(0, 4);

    expect(matchRunId({ records, id: prefix })).toEqual([login]);
  });

  it('finds a run by a prefix of its full id', () => {
    expect(matchRunId({ records, id: 'sandwright-fix-logo' })).toEqual([logout]);
  });

  it('returns every run an ambiguous prefix matches', () => {
    expect(matchRunId({ records, id: 'sandwright-fix-log' })).toEqual([login, logout]);
  });

  it('returns nothing for an unknown id', () => {
    expect(matchRunId({ records, id: 'nope' })).toEqual([]);
  });

  it('returns nothing for an empty id', () => {
    expect(matchRunId({ records, id: '' })).toEqual([]);
  });
});
