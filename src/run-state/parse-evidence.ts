import type { EvidenceFile } from '#/shared';
import { isEvidenceName } from './evidence-paths.ts';

const isFile = (value: unknown): value is EvidenceFile =>
  typeof value === 'object' &&
  value !== null &&
  'name' in value &&
  typeof value.name === 'string' &&
  isEvidenceName(value.name);

// The screenshots a record keeps, as an optional field: absent without any.
export const parseEvidence = (value: unknown) => {
  const files = Array.isArray(value) ? value.filter(isFile).map(({ name }) => ({ name })) : [];
  return files.length === 0 ? {} : { evidence: files };
};
