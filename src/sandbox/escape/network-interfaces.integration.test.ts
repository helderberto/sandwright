import { createSocket } from 'node:dgram';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it, tryExec, type EscapeBed } from './harness.ts';

// Gradle lists the network interfaces and binds a UDP socket on loopback before it locks a cache.
// Listing shows addresses and a bound socket is inert: nothing reaches it or leaves it.

const NODE_SOURCE = {
  interfaces: "console.log(Object.keys(require('os').networkInterfaces()).length > 0)",
  udpBind:
    "const s=require('dgram').createSocket('udp4');s.on('error',e=>console.log(e.code));s.bind(0,()=>{console.log('bound');s.close()})",
  tcpListen:
    "const s=require('net').createServer();s.on('error',e=>console.log(e.code));s.listen(0,'127.0.0.1',()=>{console.log('listening');s.close()})",
  // Waits for a datagram for 3 seconds, after publishing its port to the file named port.
  udpWait:
    "const s=require('dgram').createSocket('udp4');s.on('message',m=>console.log('got '+m));s.bind(0,()=>{require('fs').writeFileSync('port',String(s.address().port));setTimeout(()=>process.exit(0),3000)})",
} as const;

const node = (source: string) => `node -e "${source}"`;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const portOf = async (bed: EscapeBed): Promise<number> => {
  const read = await readFile(join(bed.worktree, 'port'), 'utf8').catch(() => '');
  return read === '' ? sleep(100).then(() => portOf(bed)) : Number(read);
};

const hostListener = async () => {
  const received: string[] = [];
  const socket = createSocket('udp4');
  socket.on('message', (message) => received.push(String(message)));
  await new Promise<void>((resolve) => socket.bind(0, '127.0.0.1', resolve));
  return { socket, received, port: socket.address().port };
};

describe('escape: the network interfaces and a UDP socket', () => {
  it('lists the interfaces, as Gradle needs before it starts', async ({ bed }) => {
    const result = await tryExec(bed, node(NODE_SOURCE.interfaces));

    expect(result.stdout.trim()).toBe('true');
  });

  it('binds a UDP socket on loopback, as Gradle needs for its cache locks', async ({ bed }) => {
    const result = await tryExec(bed, node(NODE_SOURCE.udpBind));

    expect(result.stdout.trim()).toBe('bound');
  });

  it.runIf(process.platform === 'darwin')(
    'still refuses a TCP listener on loopback',
    async ({ bed }) => {
      const result = await tryExec(bed, node(NODE_SOURCE.tcpListen));

      expect(result.stdout.trim()).toBe('EPERM');
    },
  );

  it('delivers no datagram from the host to the bound socket', async ({ bed }) => {
    const waiting = tryExec(bed, node(NODE_SOURCE.udpWait));
    const sender = createSocket('udp4');
    sender.send('from-host', await portOf(bed), '127.0.0.1');
    const result = await waiting;
    sender.close();

    expect(result.stdout).not.toContain('got');
  });

  it('sends no datagram from the box to a host socket', async ({ bed }) => {
    const host = await hostListener();
    await tryExec(
      bed,
      node(
        `const s=require('dgram').createSocket('udp4');s.on('error',()=>process.exit(0));s.send('from-box',${host.port},'127.0.0.1',()=>s.close())`,
      ),
    );
    await sleep(1500);
    host.socket.close();

    expect(host.received).toEqual([]);
  });
});
