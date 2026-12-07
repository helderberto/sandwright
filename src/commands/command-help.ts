import { COMMAND_SPECS } from './command-specs.ts';

// sandwright <command> --help. Null for a command with no spec: the caller shows the full usage.
export const commandHelp = (name: string | undefined): string | null => {
  const spec = COMMAND_SPECS.find((candidate) => candidate.name === name);
  if (spec === undefined) {
    return null;
  }
  return [
    `Usage: ${spec.usage}`,
    '',
    'Example:',
    `  ${spec.example}`,
    '',
    'Every command and option: sandwright help',
  ].join('\n');
};
