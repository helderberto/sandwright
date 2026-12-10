import { currentChoice } from './theme';

const css = (name: string): string =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export const initMermaid = async (): Promise<void> => {
  const diagrams = document.querySelectorAll<HTMLElement>('pre.mermaid');
  if (diagrams.length === 0) {
    return;
  }
  const url = '/docs/_mermaid/mermaid.esm.min.mjs';
  const { default: mermaid } = await import(/* @vite-ignore */ url);
  const dark = document.documentElement.dataset.theme === 'dark' || currentChoice() === 'dark';
  mermaid.initialize({
    startOnLoad: false,
    theme: 'base',
    themeVariables: {
      fontFamily: 'Instrument Sans, system-ui, sans-serif',
      darkMode: dark,
      background: css('--bg'),
      primaryColor: css('--raised'),
      primaryTextColor: css('--ink'),
      primaryBorderColor: css('--iron'),
      lineColor: css('--muted'),
      secondaryColor: css('--surface'),
      tertiaryColor: css('--bg'),
    },
  });
  await mermaid.run({ nodes: diagrams });
};
