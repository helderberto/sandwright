const diagrams = document.querySelectorAll('pre.mermaid');

if (diagrams.length > 0) {
  const { default: mermaid } = await import('/docs/_mermaid/mermaid.esm.min.mjs');
  mermaid.initialize({
    startOnLoad: false,
    theme: 'base',
    themeVariables: {
      fontFamily: 'Instrument Sans, system-ui, sans-serif',
      background: '#FBF9F3',
      primaryColor: '#ECE8DC',
      primaryTextColor: '#14181D',
      primaryBorderColor: '#545C65',
      lineColor: '#545C65',
      secondaryColor: '#F4F1E8',
      tertiaryColor: '#FBF9F3',
    },
  });
  await mermaid.run({ nodes: diagrams });
}
