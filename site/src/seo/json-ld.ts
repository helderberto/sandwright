import { REPO_URL } from '@/config';

const CONTEXT = 'https://schema.org';

export const softwareApplication = (site: string, description: string): object => ({
  '@context': CONTEXT,
  '@type': 'SoftwareApplication',
  name: 'sandwright',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'macOS, Linux',
  description,
  url: `${site}/`,
  license: 'https://opensource.org/licenses/MIT',
  codeRepository: REPO_URL,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
});

export const breadcrumbs = (
  site: string,
  trail: readonly { readonly name: string; readonly path: string }[],
): object => ({
  '@context': CONTEXT,
  '@type': 'BreadcrumbList',
  itemListElement: trail.map(({ name, path }, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name,
    item: site + path,
  })),
});

export const techArticle = (
  site: string,
  {
    title,
    description,
    path,
  }: { readonly title: string; readonly description: string; readonly path: string },
): object => ({
  '@context': CONTEXT,
  '@type': 'TechArticle',
  headline: title,
  description,
  url: site + path,
  inLanguage: 'en',
  publisher: { '@type': 'Organization', name: 'sandwright', url: `${site}/` },
});
