import type { Job } from '#/shared';
import {
  droppedIokitLine,
  droppedMachLine,
  droppedNetworkLines,
  droppedPortsLine,
  droppedVmLine,
  hostLogLine,
  networkOf,
  setupNetworkOf,
  SETUP_NETWORK,
} from './network-of.ts';

const agent = { networkHosts: () => ['api.anthropic.com'] };
const jobWith = (network: Job['network']) => ({ network, model: 'm' }) as Job;

describe('networkOf', () => {
  it('enforces the agent API alone by default', () => {
    expect(networkOf({ job: jobWith(undefined), agent })).toEqual({
      mode: 'enforce',
      allow: ['api.anthropic.com'],
    });
  });

  it('adds the configured hosts once and takes the configured mode', () => {
    const job = jobWith({ allow: ['registry.npmjs.org', 'api.anthropic.com'], mode: 'observe' });

    expect(networkOf({ job, agent })).toEqual({
      mode: 'observe',
      allow: ['api.anthropic.com', 'registry.npmjs.org'],
    });
  });
});

describe('networkOf, IOKit names', () => {
  it('carries the IOKit names to the run, and nothing when none are set', () => {
    const iokit = ['RootDomainUserClient'];

    expect(networkOf({ job: { model: 'm', iokit }, agent }).iokit).toEqual(iokit);
    expect(networkOf({ job: { model: 'm' }, agent })).not.toHaveProperty('iokit');
    expect(networkOf({ job: { model: 'm', iokit: [] }, agent })).not.toHaveProperty('iokit');
    expect(setupNetworkOf({ iokit }).iokit).toEqual(iokit);
  });
});

describe('networkOf, Mach names', () => {
  it('carries the Mach names to the run, and nothing when none are set', () => {
    const mach = { register: ['org.a.*'], lookup: ['com.apple.FSEvents'] };

    expect(networkOf({ job: { model: 'm', mach }, agent }).mach).toEqual(mach);
    expect(networkOf({ job: { model: 'm' }, agent })).not.toHaveProperty('mach');
    expect(
      networkOf({ job: { model: 'm', mach: { register: [], lookup: [] } }, agent }),
    ).not.toHaveProperty('mach');
    expect(setupNetworkOf({ mach }).mach).toEqual(mach);
  });
});

describe('networkOf, escalating', () => {
  it("adds the API hosts of each escalation step's agent and model", () => {
    const job: Pick<Job, 'model' | 'escalate'> = {
      model: 'a',
      escalate: [
        { agent: 'claude-code', model: 'claude-opus-5-5' },
        { agent: 'codex', model: 'gpt-x' },
      ],
    };

    const { allow } = networkOf({ job, agent: { networkHosts: () => ['first.example.com'] } });

    expect(allow[0]).toBe('first.example.com');
    expect(allow).toContain('api.anthropic.com');
    expect(allow).toContain('api.openai.com');
  });
});

describe('networkOf, by model', () => {
  it('asks the agent for the hosts of the run model alone', () => {
    const byModel = { networkHosts: (model: string) => [`${model}.example.com`] };

    expect(networkOf({ job: { model: 'a' }, agent: byModel }).allow).toEqual(['a.example.com']);
    expect(networkOf({ job: { model: 'b' }, agent: byModel }).allow).toEqual(['b.example.com']);
  });
});

describe('host ports', () => {
  it('adds the job host ports to the agent network', () => {
    const job = { hostPorts: [5432], model: 'm' };

    expect(networkOf({ job, agent }).hostPorts).toEqual([5432]);
  });

  it('adds them to setup too, and leaves none off when unset', () => {
    expect(setupNetworkOf({ hostPorts: [5432] })).toEqual({
      ...SETUP_NETWORK,
      hostPorts: [5432],
    });
    expect(setupNetworkOf({})).toEqual(SETUP_NETWORK);
    expect(networkOf({ job: jobWith(undefined), agent })).not.toHaveProperty('hostPorts');
  });
});

describe('hostLogLine', () => {
  it('names a blocked host and the line to add', () => {
    expect(hostLogLine({ event: { host: 'a.com', blocked: true, mode: 'enforce' } })).toBe(
      'sandwright: blocked host a.com. To allow it, add "a.com" to network.allow.\n',
    );
  });

  it('logs a reached host in observe mode only', () => {
    const event = { host: 'a.com', blocked: false };

    expect(hostLogLine({ event: { ...event, mode: 'observe' } })).toBe(
      'sandwright: reached host a.com\n',
    );
    expect(hostLogLine({ event: { ...event, mode: 'enforce' } })).toBeNull();
  });
});

describe('SETUP_NETWORK', () => {
  it('reaches any public host through the proxy and logs each one', () => {
    expect(SETUP_NETWORK).toEqual({ mode: 'observe', allow: [] });
  });
});

describe('droppedPortsLine', () => {
  it('names the ports and the fix, once', () => {
    expect(droppedPortsLine({ droppedHostPorts: [5432, 6379] })).toBe(
      'sandwright: host ports 5432, 6379 in sandbox.hostPorts are not open. To allow them, add them to sandbox.hostPorts in ~/.config/sandwright/config.json.\n',
    );
  });

  it('has no line when nothing was dropped', () => {
    expect(droppedPortsLine({})).toBeNull();
    expect(droppedPortsLine({ droppedHostPorts: [] })).toBeNull();
  });
});

describe('droppedMachLine', () => {
  it('names the Mach names and the fix', () => {
    expect(
      droppedMachLine({
        droppedMach: { register: ['com.evil.B'], lookup: ['com.apple.FSEvents'] },
      }),
    ).toBe(
      "sandwright: Mach names com.evil.B (register), com.apple.FSEvents (lookup) in the project's sandbox.mach are not allowed. To allow them, add them to sandbox.mach in ~/.config/sandwright/config.json.\n",
    );
  });

  it('has no line when nothing was dropped', () => {
    expect(droppedMachLine({})).toBeNull();
    expect(droppedMachLine({ droppedMach: { register: [], lookup: [] } })).toBeNull();
  });
});

describe('droppedIokitLine', () => {
  it('names the IOKit classes and the fix', () => {
    expect(droppedIokitLine({ droppedIokit: ['EvilUserClient', 'OtherClient'] })).toBe(
      "sandwright: IOKit classes EvilUserClient, OtherClient in the project's sandbox.iokit are not allowed. To allow them, add them to sandbox.iokit in ~/.config/sandwright/config.json.\n",
    );
  });

  it('has no line when nothing was dropped', () => {
    expect(droppedIokitLine({})).toBeNull();
    expect(droppedIokitLine({ droppedIokit: [] })).toBeNull();
  });
});

describe('droppedVmLine', () => {
  it('says the project asked for the VM mode and the machine file does not allow it, on macOS', () => {
    expect(droppedVmLine({ job: { droppedVm: true }, platform: 'darwin' })).toContain('sandbox.vm');
  });

  it('says nothing on Linux or when nothing was dropped', () => {
    expect(droppedVmLine({ job: { droppedVm: true }, platform: 'linux' })).toBeNull();
    expect(droppedVmLine({ job: {}, platform: 'darwin' })).toBeNull();
  });
});

describe('droppedNetworkLines', () => {
  it('names the hosts a project listed that the machine file does not allow', () => {
    const [line] = droppedNetworkLines({ droppedNetworkHosts: ['evil.com', '*.bad.io'] });

    expect(line).toContain('evil.com, *.bad.io');
    expect(line).toContain('network.allow in ~/.config/sandwright/config.json');
  });

  it('says a project observe mode is ignored', () => {
    const [line] = droppedNetworkLines({ droppedNetworkMode: true });

    expect(line).toContain('network.mode');
    expect(line).toContain('~/.config/sandwright/config.json');
  });

  it('says nothing when nothing was dropped', () => {
    expect(droppedNetworkLines({})).toEqual([]);
    expect(droppedNetworkLines({ droppedNetworkHosts: [] })).toEqual([]);
  });
});
