const SIZE = /^([1-9]\d*)([MG])$/i;
const MB_PER_GB = 1024;

// A size such as 512M or 4G, in megabytes.
export const parseMemoryMax = ({ label, value }: { label: string; value: unknown }): number => {
  const match = typeof value === 'string' ? SIZE.exec(value) : null;
  if (match === null) {
    throw new Error(`${label} must be a size such as 512M or 4G`);
  }
  const amount = Number(match[1]);
  return match[2]?.toUpperCase() === 'G' ? amount * MB_PER_GB : amount;
};
