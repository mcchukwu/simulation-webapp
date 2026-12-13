import { describe, expect, it } from 'vitest';
import { categoryLabel, sentenceCase } from './labels';

describe('categoryLabel', () => {
  it('turns a slug into a readable category', () => {
    expect(categoryLabel('chaos')).toBe('Chaos');
    expect(categoryLabel('life-and-swarms')).toBe('Life and swarms');
  });

  it('handles an empty slug', () => {
    expect(categoryLabel('')).toBe('');
  });
});

describe('sentenceCase', () => {
  it('capitalises the first letter only', () => {
    expect(sentenceCase('intermediate')).toBe('Intermediate');
    expect(sentenceCase('advanced')).toBe('Advanced');
  });

  it('handles an empty value', () => {
    expect(sentenceCase('')).toBe('');
  });
});
