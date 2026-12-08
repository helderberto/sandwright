import { livePins } from './live-pins.ts';

const WEB = '/Users/me/code/web';
const API = '/Users/me/code/api';

describe('livePins', () => {
  it('drops pins of projects with no runs', () => {
    expect(livePins({ pins: [WEB, API], repos: [API] })).toEqual([API]);
  });
});
