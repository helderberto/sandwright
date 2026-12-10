import { userInfo } from 'node:os';
import { join } from 'node:path';

// The one Lima instance sandwright's VM mode uses.
export const VM_NAME = 'sandwright';

// The login home, read from the account and not from $HOME, which a test or a wrapper may change.
export const REAL_HOME = userInfo().homedir;

// The folder the VM mounts for sandwright's own use. Each box keeps its private folders under `boxes`.
export const VM_ROOT = join(REAL_HOME, '.cache', 'sandwright', 'vm');
export const VM_BOX_DIR = join(VM_ROOT, 'boxes');

export const BWRAP_BIN = '/usr/bin/bwrap';
export const SYSTEMD_RUN_BIN = '/usr/bin/systemd-run';

// The folder inside the VM where a run's forwarded unix sockets appear.
export const GUEST_SOCKET_DIR = '/tmp';

export const SETUP_DOC = 'docs/sandbox-vm.md';
