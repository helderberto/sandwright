const RESET_MS = 1800;

export const initCopy = (root: Document | HTMLElement = document): void => {
  root.addEventListener('click', async (event) => {
    const button = event.target instanceof Element ? event.target.closest('[data-copy]') : null;
    const code = button?.parentElement?.querySelector('pre')?.textContent;
    if (!(button instanceof HTMLElement) || code === null || code === undefined) {
      return;
    }
    await navigator.clipboard.writeText(code.replace(/\n$/, ''));
    button.parentElement?.setAttribute('data-copied', '');
    const status = button.parentElement?.querySelector('[data-copy-status]');
    if (status !== null && status !== undefined) {
      status.textContent = 'Copied to clipboard';
    }
    setTimeout(() => {
      button.parentElement?.removeAttribute('data-copied');
      if (status !== null && status !== undefined) {
        status.textContent = '';
      }
    }, RESET_MS);
  });
};
