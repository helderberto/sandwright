import { quirksEnv } from './seatbelt-env.ts';

describe('quirksEnv', () => {
  it('points xcrun at the developer folder and a cache in the private tmp', () => {
    expect(
      quirksEnv({ developerDir: '/Library/Developer/CommandLineTools', tmp: '/p/tmp' }),
    ).toEqual({
      DEVELOPER_DIR: '/Library/Developer/CommandLineTools',
      xcrun_db: '/p/tmp/xcrun_db',
    });
  });

  it('leaves DEVELOPER_DIR out when no developer folder exists', () => {
    expect(quirksEnv({ developerDir: null, tmp: '/p/tmp' })).toEqual({
      xcrun_db: '/p/tmp/xcrun_db',
    });
  });
});
