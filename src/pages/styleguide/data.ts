export interface TypeToken {
  token: string;
  use: string;
  text: string;
  className: string;
}

export const TYPE_TOKENS: TypeToken[] = [
  {
    token: 'display',
    use: 'Home headline',
    text: 'Play with how the world works.',
    className:
      'font-display text-display leading-[1.05] font-semibold tracking-[-0.01em] text-balance',
  },
  {
    token: '3xl',
    use: 'Page title',
    text: 'Style guide',
    className: 'font-display text-3xl font-semibold tracking-[-0.01em] text-balance',
  },
  {
    token: '2xl',
    use: 'Section title',
    text: 'Colour',
    className: 'font-display text-2xl font-semibold tracking-[-0.01em] text-balance',
  },
  {
    token: 'xl',
    use: 'Card title',
    text: 'The Lorenz attractor',
    className: 'font-display text-xl font-semibold tracking-[-0.01em] text-balance',
  },
  {
    token: 'lg',
    use: 'Lede',
    text: 'A free library of interactive simulations.',
    className: 'font-display text-lg font-semibold tracking-[-0.01em] text-balance',
  },
  {
    token: 'base',
    use: 'Body',
    text: 'The quick brown fox jumps over the lazy dog.',
    className: 'font-sans text-base leading-relaxed font-normal text-pretty',
  },
  {
    token: 'sm',
    use: 'Control label',
    text: 'Trail length',
    className: 'font-sans text-sm leading-relaxed font-normal text-pretty',
  },
  {
    token: 'xs',
    use: 'Caption',
    text: 'Updated a moment ago',
    className: 'font-sans text-xs leading-relaxed font-normal text-pretty',
  },
];

export const BUTTON_VARIANTS = [
  { name: 'Primary', variant: 'default' },
  { name: 'Secondary', variant: 'secondary' },
  { name: 'Ghost', variant: 'ghost' },
] as const;

export const BUTTON_STATES = ['Default', 'Hover', 'Active', 'Disabled'] as const;

type ButtonVariant = (typeof BUTTON_VARIANTS)[number]['variant'];

const HOVER_CLASS: Record<ButtonVariant, string> = {
  default: 'bg-primary/80',
  secondary: 'bg-[color-mix(in_oklch,var(--glass),var(--text)_5%)]',
  ghost: 'bg-muted text-foreground dark:bg-muted/50',
};

export function stateClass(state: (typeof BUTTON_STATES)[number], variant: ButtonVariant): string {
  if (state === 'Hover') {
    return HOVER_CLASS[variant];
  }
  if (state === 'Active') {
    return 'translate-y-px';
  }
  return '';
}

export const CHIP_OPTIONS = ['Chaos', 'Life and swarms', 'Waves and light'];

export const BADGES = [
  { label: 'Neutral', variant: 'neutral' },
  { label: 'Chaos', variant: 'accent' },
  { label: 'Stable', variant: 'success' },
  { label: 'Careful', variant: 'warning' },
  { label: 'Broken', variant: 'destructive' },
  { label: 'New', variant: 'info' },
] as const;
