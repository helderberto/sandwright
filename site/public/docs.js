const diagrams = document.querySelectorAll('pre.mermaid');

if (diagrams.length > 0) {
  const { default: mermaid } = await import('/docs/_mermaid/mermaid.esm.min.mjs');
  mermaid.initialize({
    startOnLoad: false,
    theme: 'base',
    themeVariables: {
      fontFamily: 'Archivo, system-ui, sans-serif',
      background: '#F4EEE6',
      primaryColor: '#E3C99A',
      primaryTextColor: '#1E1A17',
      primaryBorderColor: '#5E554C',
      lineColor: '#5E554C',
      secondaryColor: '#F4EEE6',
      tertiaryColor: '#F4EEE6',
    },
  });
  await mermaid.run({ nodes: diagrams });
}
