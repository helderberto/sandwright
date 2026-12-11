const LINES = 5;
const MAX_CHARS = 1_000;
// Package managers print these while they work: they never say why a setup failed.
const NOISE = /^(Progress:|Downloading |\[WARN\])/;

// The setup's failure as a person reads it: its last lines that say something, not its progress.
export const setupError = ({ exitCode, output }: { exitCode: number; output: string }) => {
  const lines = output
    .split('\n')
    .map((line) => line.trimEnd())
    .filter((line) => line.trim() !== '' && !NOISE.test(line.trim()));
  if (lines.length === 0) {
    return `Setup failed (exit ${exitCode}) without output.`;
  }
  const tail = lines.slice(-LINES).join('\n');
  const text = tail.length > MAX_CHARS ? `…${tail.slice(-MAX_CHARS)}` : tail;
  return `Setup failed (exit ${exitCode}): ${text}`;
};
