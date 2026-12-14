import type { EvidenceLink } from '#/shared';

const isLink = (value: unknown): value is EvidenceLink =>
  typeof value === 'object' &&
  value !== null &&
  'name' in value &&
  typeof value.name === 'string' &&
  'url' in value &&
  typeof value.url === 'string';

// The links a record keeps, as an optional field: absent without any.
export const parseEvidence = (value: unknown) => {
  const links = Array.isArray(value)
    ? value.filter(isLink).map(({ name, url }) => ({ name, url }))
    : [];
  return links.length === 0 ? {} : { evidence: links };
};
