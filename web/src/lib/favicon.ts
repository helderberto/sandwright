// docs/assets/favicon/favicon-dark-32.png as SVG, with a dot in the failed colour when a run needs attention.
const MARK =
  '<rect width="100" height="100" rx="22" fill="#0F0E0B"/><g transform="translate(5 5) scale(0.9)"><path d="M62 18 H34 Q18 18 18 34 V66 Q18 82 34 82 H66 Q82 82 82 66 V40" fill="none" stroke="#F1EDE4" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><circle cx="50" cy="50" r="11" fill="#E8C872"/></g>';
const BADGE = '<circle cx="80" cy="20" r="18" fill="#B3261E" stroke="#F1EDE4" stroke-width="6"/>';

export const faviconHref = (attention: boolean): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${MARK}${attention ? BADGE : ''}</svg>`,
  )}`;
