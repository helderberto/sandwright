import { stackEnv } from './box-env.ts';
import { stack } from './test-stack.ts';

describe('stackEnv', () => {
  it('puts each cache folder under the box home and keeps literal env as it is', () => {
    expect(
      stackEnv({
        home: '/box/home',
        stacks: [
          stack({ cache: { GOPATH: 'go' }, env: { GOFLAGS: '-modcacherw' } }),
          stack({ cache: { CARGO_HOME: '.cargo' } }),
        ],
      }),
    ).toEqual({ GOPATH: '/box/home/go', GOFLAGS: '-modcacherw', CARGO_HOME: '/box/home/.cargo' });
  });
});
