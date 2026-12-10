import { searchEntries } from './search';

const entries = [
  { title: 'Concepts', hint: 'Page', url: '/docs/concepts/', group: 'Docs' },
  { title: 'Sandbox and safety', hint: 'Page', url: '/docs/sandbox-and-safety/', group: 'Docs' },
  { title: 'sandwright stop <run-id>', hint: 'Stop one run', url: '/docs/c/', group: 'Commands' },
];

describe('searchEntries', () => {
  it('returns the first entries for an empty query', () => {
    expect(searchEntries(entries, '')).toHaveLength(3);
  });

  it('ranks title prefixes first', () => {
    expect(searchEntries(entries, 'sand')[0]?.title).toBe('Sandbox and safety');
  });

  it('matches the hint too, and every word must match', () => {
    expect(searchEntries(entries, 'stop one').map(({ title }) => title)).toEqual([
      'sandwright stop <run-id>',
    ]);
    expect(searchEntries(entries, 'stop zzz')).toEqual([]);
  });
});
