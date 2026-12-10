import { resolveVm } from './resolve-vm.ts';

describe('resolveVm', () => {
  it('is off when neither file asks for it', () => {
    expect(resolveVm({ project: undefined, machine: undefined })).toEqual({
      on: false,
      dropped: false,
    });
    expect(resolveVm({ project: false, machine: true })).toEqual({ on: false, dropped: false });
  });

  it('is on when the machine allows it and the project asks', () => {
    expect(resolveVm({ project: true, machine: true })).toEqual({ on: true, dropped: false });
  });

  it('is on for every project when the machine says always', () => {
    expect(resolveVm({ project: undefined, machine: 'always' })).toEqual({
      on: true,
      dropped: false,
    });
    expect(resolveVm({ project: false, machine: 'always' })).toEqual({
      on: true,
      dropped: false,
    });
  });

  it('drops a project request the machine does not allow: a cloned repo cannot turn it on', () => {
    expect(resolveVm({ project: true, machine: undefined })).toEqual({ on: false, dropped: true });
    expect(resolveVm({ project: true, machine: false })).toEqual({ on: false, dropped: true });
  });
});
