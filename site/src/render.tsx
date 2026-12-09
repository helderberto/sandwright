import { renderToStaticMarkup } from 'react-dom/server';

import { Page } from './landing/page';

export const landingMarkup = (): string => renderToStaticMarkup(<Page />);
