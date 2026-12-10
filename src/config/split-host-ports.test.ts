import { splitHostPorts } from './split-host-ports.ts';

describe('splitHostPorts', () => {
  it('opens the project ports the machine allows and drops the rest', () => {
    expect(splitHostPorts({ project: [5432, 6379], machine: [5432] })).toEqual({
      open: [5432],
      dropped: [6379],
    });
  });

  it('opens nothing without a machine list', () => {
    expect(splitHostPorts({ project: [5432], machine: undefined })).toEqual({
      open: [],
      dropped: [5432],
    });
  });

  it('opens nothing without project ports, whatever the machine allows', () => {
    expect(splitHostPorts({ project: undefined, machine: [5432] })).toEqual({
      open: [],
      dropped: [],
    });
  });
});
