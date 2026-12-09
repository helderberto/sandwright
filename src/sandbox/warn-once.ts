const warned = new Set<string>();

export const warnOnce = ({ key, message }: { key: string; message: string }): void => {
  if (warned.has(key)) {
    return;
  }
  warned.add(key);
  process.stderr.write(`sandwright: ${message}\n`);
};
