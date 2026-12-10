import { DECISION_TAG, MALFORMED_REASON, VERDICT } from './constants.ts';
import type { Decision, PersonOnlyCriterion, Verdict } from './types.ts';

const TAGGED = new RegExp(`<${DECISION_TAG}>([\\s\\S]*?)</${DECISION_TAG}>`, 'g');

const MALFORMED: Decision = { verdict: VERDICT.unclear, reason: MALFORMED_REASON };

const isVerdict = (value: unknown): value is Verdict =>
  Object.values(VERDICT).some((verdict) => verdict === value);

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

const parseCriteria = (value: unknown): readonly string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string' && item.trim() !== '')
    : [];

const text = (value: unknown) =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : null;

const parsePersonOnly = (value: unknown): readonly PersonOnlyCriterion[] =>
  (Array.isArray(value) ? (value as unknown[]) : []).flatMap((item) => {
    if (typeof item !== 'object' || item === null) {
      return [];
    }
    const criterion = text(Reflect.get(item, 'criterion'));
    const automated = text(Reflect.get(item, 'automated'));
    const reason = text(Reflect.get(item, 'reason'));
    if (criterion === null || (automated === null && reason === null)) {
      return [];
    }
    return [
      {
        criterion,
        ...(automated === null ? {} : { automated }),
        ...(reason === null ? {} : { reason }),
      },
    ];
  });

// Anything but a well-formed decision is unclear: a person looks, nothing gets labelled.
export const parseDecision = (output: string): Decision => {
  const last = [...output.matchAll(TAGGED)].at(-1)?.[1];
  if (last === undefined) {
    return MALFORMED;
  }
  const raw = parseJson(last.trim());
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return MALFORMED;
  }
  const verdict: unknown = Reflect.get(raw, 'verdict');
  const reason: unknown = Reflect.get(raw, 'reason');
  if (!isVerdict(verdict) || typeof reason !== 'string' || reason.trim() === '') {
    return MALFORMED;
  }
  const priority: unknown = Reflect.get(raw, 'priority');
  const criteria = parseCriteria(Reflect.get(raw, 'criteria'));
  const personOnly = parsePersonOnly(Reflect.get(raw, 'personOnly'));
  return {
    verdict,
    reason: reason.trim(),
    ...(priority === 'high' || priority === 'low' ? { priority } : {}),
    ...(criteria.length > 0 ? { criteria } : {}),
    ...(personOnly.length > 0 ? { personOnly } : {}),
  };
};
