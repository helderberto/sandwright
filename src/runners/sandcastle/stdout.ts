// A sandbox command's output, or its error when it fails.
export const stdout = async (
  result: Promise<{ exitCode: number; stdout: string; stderr: string }>,
) => {
  const { exitCode, stdout: out, stderr } = await result;
  if (exitCode !== 0) {
    throw new Error(stderr.trim());
  }
  return out;
};
