import { quote } from './vm-shell-quote.ts';

const ENV_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

// Runs in the VM beside the command. It reads the host's heartbeat file every second and kills the
// command's whole process group when the file goes away or stops changing for 10 seconds.
export const WATCHER_JS =
  "const fs=require('fs');const f=process.argv[1];let last='',at=Date.now();" +
  "setInterval(()=>{let v=null;try{v=fs.readFileSync(f,'utf8')}catch{}" +
  "if(v===null||Date.now()-at>10000){try{process.kill(-Number(process.argv[2]),'SIGKILL')}catch{}process.exit()}" +
  'if(v!==last){last=v;at=Date.now()}},1000);';

// The jail's watcher reads fd 3 and kills the jail when it ends. The host's pipe can't cross ssh,
// so fd 3 here is a fifo no one writes: it never ends. The group kill covers the host's death.
const FD3 = 'f=$(mktemp -u /tmp/sw-fd3-XXXXXX); mkfifo "$f"; exec 3<>"$f"; rm -f "$f"';

// The script the VM runs for one command. It lives in a file, so neither the env nor the argv shows
// in the host's process list. It deletes itself first. The shell leads its own process group, which sshd
// made, so the watcher kills the shell and the command together. The shell stops the watcher when
// the command ends, since ssh waits for a forwarded connection to close.
export const remoteScript = ({
  env,
  argv,
  beat,
}: {
  env: Readonly<Record<string, string>>;
  argv: readonly string[];
  beat: string;
}): string => {
  const names = Object.keys(env);
  const bad = names.find((name) => !ENV_NAME.test(name));
  if (bad !== undefined) {
    throw new Error(`not an environment variable name: ${bad}`);
  }
  const pairs = names.map((name) => quote(`${name}=${env[name]}`));
  return [
    'rm -f -- "$0"',
    `node -e ${quote(WATCHER_JS)} ${quote(beat)} "$$" </dev/null >/dev/null 2>&1 &`,
    'watcher=$!',
    FD3,
    `env -i ${[...pairs, ...argv.map(quote)].join(' ')}`,
    'code=$?',
    'kill "$watcher" 2>/dev/null',
    'exit "$code"',
    '',
  ].join('\n');
};
