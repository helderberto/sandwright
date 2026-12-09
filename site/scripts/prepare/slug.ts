export const slugify = (heading: string): string =>
  heading
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*_]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s/g, '-');

export const uniqueSlugs = (headings: readonly string[]): readonly string[] =>
  headings.reduce<readonly string[]>((slugs, heading) => {
    const base = slugify(heading);
    const taken = slugs.filter(
      (slug) => slug === base || (/-\d+$/.test(slug) && slug.startsWith(`${base}-`)),
    ).length;
    return [...slugs, taken === 0 ? base : `${base}-${taken}`];
  }, []);
