import type { EvidenceConfig, EvidenceTheme } from '#/shared';
import { PROJECT_FILE } from './constants.ts';
import { asRecord, parseString, rejectUnknownKeys } from './parse-config.ts';

const THEMES: readonly EvidenceTheme[] = ['light', 'dark'];

const DEFAULT_WIDTHS = [1280];

const isWidth = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value > 0;

const isTheme = (value: unknown): value is EvidenceTheme => THEMES.some((theme) => theme === value);

const parseWidths = (value: unknown) => {
  if (value === undefined) {
    return DEFAULT_WIDTHS;
  }
  if (!Array.isArray(value) || value.length === 0 || !value.every(isWidth)) {
    throw new Error(`${PROJECT_FILE}: evidence.widths must be a list of positive whole numbers`);
  }
  return value;
};

const parseThemes = (value: unknown): readonly EvidenceTheme[] => {
  if (value === undefined) {
    return ['light'];
  }
  if (!Array.isArray(value) || value.length === 0 || !value.every(isTheme)) {
    throw new Error(`${PROJECT_FILE}: evidence.themes must be a list of ${THEMES.join(', ')}`);
  }
  return value;
};

export const parseEvidence = (value: unknown): EvidenceConfig => {
  const raw = asRecord({ file: PROJECT_FILE, path: 'evidence', value });
  rejectUnknownKeys({ file: PROJECT_FILE, raw, allowed: ['command', 'widths', 'themes'] });
  return {
    command: parseString({ file: PROJECT_FILE, path: 'evidence.command', value: raw.command }),
    widths: parseWidths(raw.widths),
    themes: parseThemes(raw.themes),
  };
};
