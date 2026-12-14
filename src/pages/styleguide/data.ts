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

export interface StyleSection {
  id: string;
  label: string;
  group: string;
}

export const SECTIONS: StyleSection[] = [
  { id: 'sg-colour', label: 'Colour', group: 'Foundations' },
  { id: 'sg-type', label: 'Type', group: 'Foundations' },
  { id: 'sg-buttons', label: 'Buttons', group: 'Controls' },
  { id: 'sg-focus', label: 'Focus', group: 'Controls' },
  { id: 'sg-navigation', label: 'Navigation', group: 'Controls' },
  { id: 'sg-inputs', label: 'Inputs and switches', group: 'Controls' },
  { id: 'sg-sliders', label: 'Sliders', group: 'Controls' },
  { id: 'sg-chips', label: 'Chips', group: 'Controls' },
  { id: 'sg-badges', label: 'Badges', group: 'Feedback' },
  { id: 'sg-tooltips', label: 'Tooltips', group: 'Feedback' },
  { id: 'sg-states', label: 'States', group: 'Feedback' },
  { id: 'sg-cards', label: 'Cards', group: 'Surfaces' },
  { id: 'sg-glass', label: 'Glass and HUD panels', group: 'Surfaces' },
  { id: 'sg-dialog', label: 'Dialog', group: 'Overlays' },
  { id: 'sg-sheet', label: 'Sheet', group: 'Overlays' },
  { id: 'sg-motion', label: 'Motion', group: 'Motion' },
];

export const SECTION_GROUPS = [...new Set(SECTIONS.map((section) => section.group))];

export const BUTTON_VARIANTS = [
  { name: 'Primary', variant: 'default' },
  { name: 'Secondary', variant: 'secondary' },
  { name: 'Outline', variant: 'outline' },
  { name: 'Ghost', variant: 'ghost' },
  { name: 'Destructive', variant: 'destructive' },
  { name: 'Link', variant: 'link' },
] as const;

export const BUTTON_STATES = ['Default', 'Hover', 'Active', 'Focus', 'Disabled'] as const;

export type ButtonVariant = (typeof BUTTON_VARIANTS)[number]['variant'];
export type ButtonState = (typeof BUTTON_STATES)[number];

const HOVER_CLASS: Record<ButtonVariant, string> = {
  default:
    'brightness-105 shadow-[0_0_28px_color-mix(in_oklch,var(--accent)_45%,transparent),inset_0_1px_0_color-mix(in_oklch,var(--accent-ink)_18%,transparent)]',
  secondary:
    'border-[color-mix(in_oklch,var(--accent)_55%,transparent)] bg-[color-mix(in_oklch,var(--accent)_10%,var(--glass))]',
  outline:
    'border-[color-mix(in_oklch,var(--accent)_55%,transparent)] bg-[color-mix(in_oklch,var(--accent)_8%,transparent)]',
  ghost: 'bg-[color-mix(in_oklch,var(--glass)_70%,transparent)]',
  destructive:
    'bg-[color-mix(in_oklch,var(--danger)_16%,transparent)] dark:bg-[color-mix(in_oklch,var(--danger)_24%,transparent)]',
  link: 'underline',
};

const ACTIVE_SHADOW = 'shadow-[inset_0_2px_6px_color-mix(in_oklch,var(--shadow)_24%,transparent)]';

const ACTIVE_CLASS: Record<ButtonVariant, string> = {
  default: `translate-y-px scale-[0.98] brightness-90 ${ACTIVE_SHADOW}`,
  secondary: `translate-y-px scale-[0.98] ${ACTIVE_SHADOW}`,
  outline: `translate-y-px scale-[0.98] ${ACTIVE_SHADOW}`,
  ghost: `translate-y-px scale-[0.98] ${ACTIVE_SHADOW}`,
  destructive: `translate-y-px scale-[0.98] brightness-90 ${ACTIVE_SHADOW}`,
  link: 'translate-y-0 scale-100 shadow-none',
};

export function stateClass(state: ButtonState, variant: ButtonVariant): string {
  if (state === 'Hover') {
    return HOVER_CLASS[variant];
  }
  if (state === 'Active') {
    return ACTIVE_CLASS[variant];
  }
  if (state === 'Focus') {
    return 'outline-2 outline-offset-0 outline-focus';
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
