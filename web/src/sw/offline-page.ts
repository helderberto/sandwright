export const OFFLINE_TITLE = 'Can’t reach sandwright on this machine';

// Inlined into the page, so it uses nothing from this module's scope.
export const startCommand = ({
  hostname,
  port,
}: {
  readonly hostname: string;
  readonly port: string;
}): string => {
  const flags = [
    port !== '' && port !== '4477' ? `--port ${port}` : '',
    ['localhost', '127.0.0.1', '[::1]', '::1'].includes(hostname) ? '' : '--lan',
  ].filter((flag) => flag !== '');
  return ['sandwright dashboard', ...flags].join(' ');
};

interface Command {
  readonly label: string;
  readonly text: string;
  readonly start?: boolean;
}

const card = ({ label, text, start }: Command): string => `
        <div class="cmd">
          <code${start === true ? ' data-start' : ''}>${text}</code>
          <button type="button" class="copy" aria-label="Copy command: ${text}">Copy</button>
        </div>
        <p class="label">${label}</p>`;

const STYLE = `
      :root { color-scheme: light dark; --ink: #0f0e0b; --paper: #f1ede4; --sand: #e8c872; --ochre: #7a5a0e;
        --background: light-dark(#fbf9f3, var(--ink)); --foreground: light-dark(#14181d, var(--paper)); --surface: light-dark(#f4f1e8, #161410); --muted: light-dark(#ece8dc, #1e1b16); --muted-foreground: light-dark(#545c65, #a8a194); --border: light-dark(#e0dbcc, #2a2620); --input: light-dark(#85806f, #746d5f); --ring: light-dark(var(--ochre), var(--sand)); --primary: light-dark(var(--ochre), var(--sand)); --destructive: light-dark(#b3261e, #f28b7f); }
      * { box-sizing: border-box; }
      body { margin: 0; min-height: 100vh; background: var(--background); color: var(--foreground); font: 16px/1.5 -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, Roboto, 'Helvetica Neue', Arial, sans-serif; }
      header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: .75rem 1rem; background: light-dark(var(--ink), #0b0a08); border-bottom: 1px solid #2a2620; color: var(--paper); }
      .brand { font-weight: 600; letter-spacing: -.01em; }
      .status { display: inline-flex; align-items: center; gap: .5rem; height: 1.75rem; padding: 0 .625rem; border: 1px solid #2a2620; border-radius: 999px; font-size: .75rem; font-weight: 500; }
      .dot { width: .5rem; height: .5rem; border-radius: 50%; background: #dcab5e; animation: pulse 2s cubic-bezier(.4, 0, .6, 1) infinite; }
      @keyframes pulse { 50% { opacity: .5; } }
      main { max-width: 40rem; margin: 0 auto; padding: 2rem 1rem 3rem; }
      h1 { margin: 0 0 .5rem; font-size: 1.5rem; line-height: 1.25; letter-spacing: -.02em; text-wrap: balance; }
      .lead { margin: 0 0 1.5rem; color: var(--muted-foreground); }
      section { margin-bottom: 1rem; padding: 1.25rem; border: 1px solid var(--border); border-radius: .75rem; background: var(--surface); }
      h2 { margin: 0 0 .75rem; font-size: 1rem; font-weight: 600; }
      .note { margin: -.5rem 0 1rem; color: var(--muted-foreground); font-size: .875rem; }
      .cmd { display: flex; align-items: center; gap: .5rem; padding: .25rem .25rem .25rem .75rem; border: 1px solid var(--border); border-radius: .375rem; background: var(--muted); }
      .cmd + .label { margin: .375rem 0 1rem; color: var(--muted-foreground); font-size: .8125rem; }
      .cmd + .label:last-child { margin-bottom: 0; }
      code { flex: 1; min-width: 0; white-space: pre-wrap; overflow-wrap: anywhere; font: .8125rem ui-monospace, 'SF Mono', SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace; color: var(--foreground); }
      button { font: inherit; font-size: .875rem; font-weight: 500; cursor: pointer; border-radius: .375rem; transition: background-color .15s, border-color .15s; }
      .copy { flex: none; min-width: 4.5rem; height: 2rem; padding: 0 .75rem; border: 1px solid var(--border); background: var(--surface); color: var(--foreground); font-size: .75rem; }
      .copy:hover { background: var(--muted); border-color: var(--input); }
      .reload { height: 2.25rem; margin-top: .25rem; padding: 0 1rem; border: 0; background: var(--sand); color: var(--ink); }
      .reload:hover { background: color-mix(in oklab, var(--sand) 90%, transparent); }
      :focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
      .log { margin: 1rem 0 0; color: var(--muted-foreground); font-size: .875rem; }
      @media (prefers-reduced-motion: reduce) { .dot { animation: none; } button { transition: none; } }`;

const SCRIPT = `
      const startCommand = ${startCommand.toString()};
      const start = startCommand({ hostname: location.hostname, port: location.port });
      document.querySelectorAll('[data-start]').forEach((node) => {
        node.textContent = start;
        node.nextElementSibling.setAttribute('aria-label', 'Copy command: ' + start);
      });
      document.querySelectorAll('.copy').forEach((button) => {
        button.addEventListener('click', async () => {
          const text = button.previousElementSibling.textContent;
          try {
            await navigator.clipboard.writeText(text);
            button.textContent = 'Copied';
          } catch {
            button.textContent = 'Press Ctrl+C';
          }
          setTimeout(() => { button.textContent = 'Copy'; }, 1600);
        });
      });
      const retry = async () => {
        try {
          const response = await fetch('/api/health', { cache: 'no-store' });
          if (response.ok) { location.reload(); }
        } catch {}
      };
      setInterval(retry, 3000);
      document.querySelector('.reload').addEventListener('click', () => location.reload());`;

export const offlinePageHtml = (): string => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light dark">
    <title>sandwright</title>
    <style>${STYLE}
    </style>
  </head>
  <body>
    <header>
      <span class="brand">sandwright</span>
      <p class="status" role="status" style="margin:0"><span class="dot" aria-hidden="true"></span>Retrying…</p>
    </header>
    <main>
      <h1>${OFFLINE_TITLE}</h1>
      <p class="lead">The dashboard server isn’t answering. This page checks every few seconds and reloads once it is back.</p>
      <section aria-labelledby="start">
        <h2 id="start">Start the dashboard</h2>
        <p class="note">Run this in a terminal.</p>${card({ label: 'Runs until you close the terminal.', text: 'sandwright dashboard', start: true })}
        <button type="button" class="reload">Reload now</button>
      </section>
      <section aria-labelledby="service">
        <h2 id="service">Keep it running</h2>
        <p class="note">The login service starts the dashboard after every reboot, on port 4477, this machine only.</p>${card({ label: 'Install it once.', text: 'sandwright service install' })}${card({ label: 'Installed but down? Restart it on Linux.', text: 'systemctl --user restart sandwright.service' })}${card({ label: 'Or on macOS.', text: 'launchctl kickstart -k gui/$(id -u)/dev.sandwright.agent' })}
      </section>
      <section aria-labelledby="diagnose">
        <h2 id="diagnose">Find out why</h2>${card({ label: 'What runs, what needs you, and whether the dashboard is up.', text: 'sandwright status' })}${card({ label: 'Checks the setup and prints the fix for each failure.', text: 'sandwright doctor' })}
        <p class="log">Service log: <code>~/.local/state/sandwright/logs/service.log</code></p>
      </section>
    </main>
    <script>${SCRIPT}
    </script>
  </body>
</html>
`;
