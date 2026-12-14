import { formatReadiness } from '#/doctor';
import { machineReadiness } from './machine-readiness.ts';
import { useColor } from './use-color.ts';

export const healthCommand = async (argv: string[]) => {
  const unknown = argv.find((arg) => arg !== '--json');
  if (unknown !== undefined) {
    throw new Error(`Unknown health option: ${unknown}. Usage: sandwright health [--json]`);
  }
  const readiness = await machineReadiness();
  const color = useColor({ isTTY: process.stdout.isTTY, env: process.env });
  console.log(
    argv.includes('--json')
      ? JSON.stringify(readiness, null, 2)
      : formatReadiness({ readiness, color }),
  );
  return readiness.ok ? 0 : 1;
};
