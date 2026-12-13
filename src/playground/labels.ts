/** A slug such as life-and-swarms becomes "Life and swarms". */
export function categoryLabel(slug: string): string {
  const words = slug.replace(/-/g, ' ').trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : '';
}

/** A lowercase enum such as intermediate becomes "Intermediate". */
export function sentenceCase(value: string): string {
  const text = value.trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
}
