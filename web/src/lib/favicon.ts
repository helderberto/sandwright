// docs/assets/favicon/favicon-dark-32.png as SVG, with a dot in the failed colour when a run needs attention.
const MARK =
  '<rect width="100" height="100" rx="22" fill="#0A0A0A"/><g transform="translate(5 5) scale(0.9)"><path d="M60 18 H32 Q18 18 18 32 V68 Q18 82 32 82 H68 Q82 82 82 68 V42" fill="none" stroke="#EDEDED" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><circle cx="50" cy="50" r="12" fill="#FFB38A"/></g>';
const BADGE = '<circle cx="80" cy="20" r="18" fill="#B3261E" stroke="#EDEDED" stroke-width="6"/>';

export const faviconHref = (attention: boolean): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${MARK}${attention ? BADGE : ''}</svg>`,
  )}`;
