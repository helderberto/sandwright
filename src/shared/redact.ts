import { SECRET_PATTERN } from './constants.js';

const URL_CREDENTIALS = /\/\/[^/\s@]+@/g;
const SECRETS = new RegExp(SECRET_PATTERN.source, 'g');

export const redact = (text: string) =>
  text.replace(URL_CREDENTIALS, '//***@').replace(SECRETS, '***');
