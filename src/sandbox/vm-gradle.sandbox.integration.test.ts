import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { openBox } from './open-box.ts';
import type { Box } from './types.ts';
import { hostExec } from './vm-host-exec.ts';
import { removeVmTempDir, vmAvailable, vmSpec, vmTempDir } from './vm-bed.ts';

const LIBS = '/usr/local/share/java-libs';

// Gradle and the JUnit jars live in the VM image, put there once by hand: a box has no network
// to fetch them, and none of this is part of sandwright.
const gradleInVm = async () =>
  (await vmAvailable()) &&
  (
    await hostExec({
      bin: 'limactl',
      args: [
        'shell',
        'sandwright',
        '--',
        'sh',
        '-c',
        `command -v gradle && test -f ${LIBS}/junit-4.13.2.jar && test -f ${LIBS}/hamcrest-core-1.3.jar`,
      ],
    })
  ).ok;

const available = await gradleInVm();

const BUILD = `
plugins { id 'java' }
repositories { flatDir { dirs '${LIBS}' } }
dependencies {
  testImplementation ':junit:4.13.2'
  testImplementation ':hamcrest-core:1.3'
}
test { useJUnit() }
`;

// A test that starts a server on loopback and talks to it, as supertest and httptest do.
const TEST = `
import static org.junit.Assert.assertEquals;
import java.io.*;
import java.net.*;
import org.junit.Test;

public class ServerTest {
  @Test
  public void talksToItsOwnLoopbackServer() throws Exception {
    try (ServerSocket server = new ServerSocket(0, 1, InetAddress.getLoopbackAddress())) {
      Thread acceptor = new Thread(() -> {
        try (Socket client = server.accept()) {
          client.getOutputStream().write("pong\\n".getBytes());
        } catch (IOException e) {
          throw new RuntimeException(e);
        }
      });
      acceptor.start();
      try (Socket socket = new Socket(InetAddress.getLoopbackAddress(), server.getLocalPort())) {
        assertEquals("pong", new BufferedReader(new InputStreamReader(socket.getInputStream())).readLine());
      }
    }
  }
}
`;

describe.runIf(available)('Gradle in the VM box', () => {
  const opened: { box?: Box; dir?: string } = {};

  beforeEach(async () => {
    opened.box = await openBox({ vm: true });
    opened.dir = await vmTempDir();
  });

  afterEach(async () => {
    opened.box?.close();
    if (opened.dir !== undefined) {
      await removeVmTempDir(opened.dir);
    }
  });

  it('runs a test that starts a loopback server, which Seatbelt cannot allow', async () => {
    const { box, dir } = opened;
    if (box === undefined || dir === undefined) {
      throw new Error('box not open');
    }
    const tests = join(dir, 'src', 'test', 'java');
    await mkdir(tests, { recursive: true });
    await writeFile(join(dir, 'settings.gradle'), "rootProject.name = 'fixture'\n");
    await writeFile(join(dir, 'build.gradle'), BUILD);
    await writeFile(join(tests, 'ServerTest.java'), TEST);

    const result = await box.run(
      vmSpec({
        worktree: dir,
        argv: ['gradle', '--offline', '--no-daemon', '--console=plain', 'test'],
        env: { GRADLE_USER_HOME: join(box.home, 'gradle') },
      }),
      { timeoutMs: 240_000 },
    );

    expect(result.stdout + result.stderr).toContain('BUILD SUCCESSFUL');
    expect(result.exitCode).toBe(0);
  }, 300_000);
});
