import { describe, expect, it } from 'vitest';
import { makeCategory, text } from './validate.fixtures';
import { categoryProblems } from './validate';

describe('categoryProblems', () => {
  it('accepts a well formed category', () => {
    expect(categoryProblems([{ slug: 'chaos', category: makeCategory() }])).toEqual([]);
  });

  it('accepts an empty discovery', () => {
    expect(categoryProblems([])).toEqual([]);
  });

  it('rejects a slug that is not lowercase kebab-case', () => {
    const problems = categoryProblems([
      { slug: 'Fluids', category: makeCategory({ slug: 'Fluids' }) },
    ]);
    expect(text(problems)).toContain(
      'categories/Fluids.ts: slug "Fluids" is not lowercase kebab-case',
    );
  });

  it('rejects a slug that differs from the file name', () => {
    const problems = categoryProblems([
      { slug: 'chaos', category: makeCategory({ slug: 'chaos-2' }) },
    ]);
    expect(text(problems)).toContain(
      'categories/chaos.ts: slug "chaos-2" must match the file name "chaos"',
    );
  });

  it.each(['title', 'tagline', 'description'] as const)('rejects an empty %s', (field) => {
    const problems = categoryProblems([
      { slug: 'chaos', category: makeCategory({ [field]: ' ' }) },
    ]);
    expect(text(problems)).toContain(`categories/chaos.ts: ${field} must not be empty`);
  });

  it('rejects an accent that is not a colour tone', () => {
    const bad = { ...makeCategory(), accent: 'bg' } as unknown as ReturnType<typeof makeCategory>;
    const problems = categoryProblems([{ slug: 'chaos', category: bad }]);
    expect(text(problems)).toContain('categories/chaos.ts: accent "bg" is not a colour tone');
  });

  it('rejects an unknown ambient profile', () => {
    const bad = { ...makeCategory(), ambient: 'lava' } as unknown as ReturnType<
      typeof makeCategory
    >;
    const problems = categoryProblems([{ slug: 'chaos', category: bad }]);
    expect(text(problems)).toContain(
      'categories/chaos.ts: ambient "lava" is not an ambient profile',
    );
  });

  it('rejects duplicate category slugs', () => {
    const problems = categoryProblems([
      { slug: 'chaos', category: makeCategory() },
      { slug: 'chaos', category: makeCategory() },
    ]);
    expect(text(problems)).toContain('categories/chaos.ts: duplicate category slug "chaos"');
  });
});
