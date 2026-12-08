import { isThisMachine } from './this-machine';

describe('isThisMachine', () => {
  it.each([
    ['localhost', true],
    ['127.0.0.1', true],
    ['my-mac.local', false],
    ['192.168.1.20', false],
  ])('reads %s as this machine: %s', (hostname, local) => {
    expect(isThisMachine(hostname)).toBe(local);
  });
});
