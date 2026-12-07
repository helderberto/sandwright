import { basename, resolve } from 'node:path';
import { pathRefusal } from './check-edit.ts';
import type { GuardContext } from './types.ts';

// Best effort: the publish hold stays the gate, since no command filter is complete.
const REDIRECT = /(?:^|[^<>])>{1,2}\|?\s*(?!&)([^\s;&|<>()]+)/g;
const SEGMENT = /&&|\|\||[;|&\n`()]|\$\(/;
const INLINE_SCRIPT =
  /(?:^|[\s;&|(`])(?:python3?|node|perl|ruby)\s(?:[^;&|\n]*\s)?(?:-c|-e|--eval)\s/;
const SCRIPT_TOKEN = /[\s'"`(),;=]+/;
const IN_PLACE = /^-\w*i|^--in-place/;

const stripQuotes = (word: string) => word.replace(/["']/g, '');

const refusalFor = ({ words, cwd, checkPaths }: { words: readonly string[] } & GuardContext) =>
  words
    .filter((word) => word !== '')
    .map((word) => pathRefusal({ path: resolve(cwd, word), cwd, checkPaths }))
    .find((refusal) => refusal !== null) ?? null;

const targets = (words: readonly string[]) => {
  const [name = '', ...args] = words;
  const paths = args.filter((word) => !word.startsWith('-'));
  if (['rm', 'mv', 'tee'].includes(name)) {
    return paths;
  }
  if (['cp', 'install', 'ln'].includes(name)) {
    return paths.slice(-1);
  }
  if (['sed', 'perl'].includes(name)) {
    return args.some((word) => IN_PLACE.test(word)) ? paths : [];
  }
  if (name === 'git') {
    const at = args.findIndex((word) => word === 'checkout' || word === 'restore');
    return at === -1 ? [] : paths.filter((word) => args.indexOf(word) > at);
  }
  return [];
};

const commandWords = (segment: string) => {
  const words = segment.trim().split(/\s+/).map(stripQuotes);
  const start = words.findIndex((word) => !/^\w+=/.test(word));
  return start === -1 ? [] : [basename(words[start] ?? ''), ...words.slice(start + 1)];
};

export const checkShellWrite = ({
  command,
  cwd,
  checkPaths,
}: { command: string } & GuardContext) => {
  const redirected = [...command.matchAll(REDIRECT)].map(([, target = '']) => stripQuotes(target));
  const written = command.split(SEGMENT).flatMap((segment) => targets(commandWords(segment)));
  const scripted = INLINE_SCRIPT.test(command) ? command.split(SCRIPT_TOKEN) : [];
  return refusalFor({ words: [...redirected, ...written, ...scripted], cwd, checkPaths });
};
