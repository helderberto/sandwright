import { SETUP_DOC, VM_BOX_DIR, VM_NAME } from './vm-constants.ts';
import { isMounted } from './vm-mounts.ts';
import { parseVmList, type VmMount, type VmState } from './parse-vm-list.ts';
import { parseProbe, probeScript, type VmFacts } from './vm-probe-script.ts';
import { quote } from './vm-shell-quote.ts';

export interface VmExecResult {
  readonly ok: boolean;
  readonly stdout: string;
  readonly error: string;
  readonly missing: boolean;
}

export type VmExec = (input: {
  readonly bin: string;
  readonly args: readonly string[];
  readonly timeoutMs?: number;
}) => Promise<VmExecResult>;

export interface VmReady {
  readonly ok: true;
  readonly sshConfig: string;
  readonly alias: string;
  readonly mounts: readonly VmMount[];
  readonly facts: VmFacts;
}

export interface VmRefused {
  readonly ok: false;
  readonly detail: string;
  readonly fix: string;
}

export type VmProbe = VmReady | VmRefused;

const refuse = ({ detail, fix }: { detail: string; fix: string }): VmRefused => ({
  ok: false,
  detail,
  fix,
});

const SEE = `see ${SETUP_DOC}`;

const installTool = `limactl shell ${VM_NAME} sudo apt-get install -y bubblewrap nodejs git ca-certificates`;

// The refusal for what the VM's own probe found wrong, or null when it can run a box.
export const refusalOfFacts = (facts: VmFacts): VmRefused | null => {
  if (facts.os !== 'Linux') {
    return refuse({
      detail: `the VM "${VM_NAME}" is not a Linux machine (uname says "${facts.os}")`,
      fix: `create it from a Linux image: ${SEE}`,
    });
  }
  if (facts.bwrap === null) {
    return refuse({ detail: `bwrap is not installed in the VM "${VM_NAME}"`, fix: installTool });
  }
  if (facts.usernsError !== null) {
    return refuse({
      detail: `bwrap can't start a sandbox in the VM "${VM_NAME}": ${facts.usernsError}`,
      fix: `use a Debian image, or allow unprivileged user namespaces in the VM: ${SEE}`,
    });
  }
  if (!facts.node) {
    return refuse({
      detail: `node is not installed in the VM "${VM_NAME}", so the sandbox's proxy bridge can't start`,
      fix: installTool,
    });
  }
  return null;
};

const notRunning = ({ status, why = '' }: { status: string; why?: string }): VmRefused =>
  refuse({
    detail: `the VM "${VM_NAME}" is not running (${status})${why}`,
    fix: `limactl start ${VM_NAME}`,
  });

const START_TIMEOUT_MS = 5 * 60_000;

const listVm = async ({
  exec,
}: {
  exec: VmExec;
}): Promise<{ readonly state: VmState } | { readonly refusal: VmRefused }> => {
  const listed = await exec({ bin: 'limactl', args: ['list', '--json'] });
  if (listed.missing) {
    return {
      refusal: refuse({
        detail: 'limactl is not installed',
        fix: `brew install lima, then set up the VM: ${SEE}`,
      }),
    };
  }
  if (!listed.ok) {
    return {
      refusal: refuse({
        detail: `limactl list failed: ${listed.error}`,
        fix: 'run limactl list by hand to see why',
      }),
    };
  }
  return { state: parseVmList({ stdout: listed.stdout, name: VM_NAME }) };
};

const startVm = async ({
  exec,
  status,
}: {
  exec: VmExec;
  status: string;
}): Promise<{ readonly state: VmState } | { readonly refusal: VmRefused }> => {
  const started = await exec({
    bin: 'limactl',
    args: ['start', VM_NAME],
    timeoutMs: START_TIMEOUT_MS,
  });
  return started.ok
    ? listVm({ exec })
    : { refusal: notRunning({ status, why: `, and starting it failed: ${started.error}` }) };
};

// Whether the VM can run a box, and if not, what is wrong and how to fix it. A box never runs
// without the VM: there is no fallback. With `start`, a stopped VM is started once first; if it
// won't start, the refusal is the same one a stopped VM gets, plus why the start failed.
export const probeVm = async ({
  exec,
  start = false,
}: {
  exec: VmExec;
  start?: boolean;
}): Promise<VmProbe> => {
  const first = await listVm({ exec });
  if ('refusal' in first) {
    return first.refusal;
  }
  const second =
    start && first.state.kind === 'stopped'
      ? await startVm({ exec, status: first.state.status })
      : first;
  if ('refusal' in second) {
    return second.refusal;
  }
  const { state } = second;
  if (state.kind === 'missing') {
    return refuse({
      detail: `the VM "${VM_NAME}" does not exist`,
      fix: `create it: ${SEE}`,
    });
  }
  if (state.kind === 'stopped') {
    return notRunning({ status: state.status });
  }
  if (!isMounted({ path: VM_BOX_DIR, mounts: state.mounts, writable: true })) {
    return refuse({
      detail: `the VM "${VM_NAME}" does not mount ${VM_BOX_DIR} for writing`,
      fix: `recreate the VM with that mount: ${SEE}`,
    });
  }
  const probed = await exec({
    bin: 'ssh',
    args: [
      '-F',
      state.sshConfig,
      '-o',
      'ControlMaster=no',
      '-o',
      'ControlPath=none',
      '-o',
      'LogLevel=ERROR',
      state.alias,
      '--',
      `sh -c ${quote(probeScript())}`,
    ],
  });
  if (!probed.ok) {
    return refuse({
      detail: `can't reach the VM "${VM_NAME}" over ssh: ${probed.error}`,
      fix: `limactl stop ${VM_NAME} && limactl start ${VM_NAME}`,
    });
  }
  const facts = parseProbe(probed.stdout);
  return (
    refusalOfFacts(facts) ?? {
      ok: true,
      sshConfig: state.sshConfig,
      alias: state.alias,
      mounts: state.mounts,
      facts,
    }
  );
};
