const diagrams = document.querySelectorAll('pre.mermaid');

if (diagrams.length > 0) {
  const { default: mermaid } = await import('/docs/_mermaid/mermaid.esm.min.mjs');
  mermaid.initialize({
    startOnLoad: false,
    theme: 'base',
    themeVariables: {
      fontFamily: 'Hanken Grotesk, system-ui, sans-serif',
      background: '#FFFFFF',
      primaryColor: '#EFEFEF',
      primaryTextColor: '#0A0A0A',
      primaryBorderColor: '#5F5F5F',
      lineColor: '#5F5F5F',
      secondaryColor: '#F7F7F7',
      tertiaryColor: '#FFFFFF',
    },
  });
  await mermaid.run({ nodes: diagrams });
}
