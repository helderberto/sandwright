import { type CSSProperties } from 'react';

// React's style type has no custom properties, so the cast lives here, once.
export const vars = (values: Readonly<Record<string, string | number>>): CSSProperties =>
  values as CSSProperties;
