export const initSheet = (): void => {
  const sheet = document.querySelector<HTMLDialogElement>('#sheet');
  if (sheet === null) {
    return;
  }
  const toggle = document.querySelector('[data-sheet-open]');
  sheet.addEventListener('close', () => toggle?.setAttribute('aria-expanded', 'false'));
  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('[data-sheet-open]') != null) {
      sheet.showModal();
      toggle?.setAttribute('aria-expanded', 'true');
    }
    if (target?.closest('[data-sheet-close]') != null || target === sheet) {
      sheet.close();
    }
    if (target?.closest('#sheet a') != null) {
      sheet.close();
    }
  });
};
