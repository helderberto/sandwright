import { RUN_IDS } from './constants.ts';
import type { CompletionCommand, Shell } from './types.ts';

const bash = (commands: readonly CompletionCommand[]) => {
  const cases = commands.map(({ name, flags, runIds }) => {
    const words = [...flags, ...(runIds ? [`$(${RUN_IDS})`] : [])].join(' ');
    return `    ${name}) words="${words}" ;;`;
  });
  return [
    '_sandwright() {',
    '  local cur=${COMP_WORDS[COMP_CWORD]} words=""',
    '  if [ "$COMP_CWORD" -eq 1 ]; then',
    `    COMPREPLY=($(compgen -W "${commands.map(({ name }) => name).join(' ')}" -- "$cur"))`,
    '    return',
    '  fi',
    '  case "${COMP_WORDS[1]}" in',
    ...cases,
    '  esac',
    '  COMPREPLY=($(compgen -W "$words" -- "$cur"))',
    '}',
    'complete -o default -F _sandwright sandwright',
  ];
};

const zsh = (commands: readonly CompletionCommand[]) => {
  const cases = commands.map(({ name, flags, runIds }) => {
    const words = [...flags, ...(runIds ? [`\${(f)"$(${RUN_IDS})"}`] : [])].join(' ');
    return `    ${name}) compadd -- ${words} ;;`;
  });
  return [
    '#compdef sandwright',
    '_sandwright() {',
    '  if (( CURRENT == 2 )); then',
    `    compadd -- ${commands.map(({ name }) => name).join(' ')}`,
    '    return',
    '  fi',
    '  case $words[2] in',
    ...cases,
    '  esac',
    '  _files',
    '}',
    'compdef _sandwright sandwright',
  ];
};

const fishFor = (name: string) => `complete -c sandwright -n '__fish_seen_subcommand_from ${name}'`;

const fish = (commands: readonly CompletionCommand[]) => [
  `complete -c sandwright -f -n __fish_use_subcommand -a '${commands.map(({ name }) => name).join(' ')}'`,
  ...commands.flatMap(({ name, flags, runIds }) => [
    ...flags.map((flag) =>
      flag.startsWith('--')
        ? `${fishFor(name)} -l ${flag.slice(2)}`
        : `${fishFor(name)} -a ${flag}`,
    ),
    ...(runIds
      ? [`complete -c sandwright -f -n '__fish_seen_subcommand_from ${name}' -a '(${RUN_IDS})'`]
      : []),
  ]),
];

const SCRIPTS: Readonly<Record<Shell, (commands: readonly CompletionCommand[]) => string[]>> = {
  bash,
  zsh,
  fish,
};

// sandwright completion <shell>: run ids come from the state folder each time a tab is pressed.
export const completionScript = ({
  shell,
  commands,
}: {
  shell: Shell;
  commands: readonly CompletionCommand[];
}) => `${SCRIPTS[shell](commands).join('\n')}\n`;
