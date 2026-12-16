import type { ViewInsets } from '../engine/viewInsets';

export const EMPTY_INSETS: ViewInsets = { top: 0, right: 0, bottom: 0, left: 0 };

export function normalizeInsets(input: Partial<ViewInsets> | undefined): ViewInsets {
  const clean = (value: number | undefined) =>
    typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
  return {
    top: clean(input?.top),
    right: clean(input?.right),
    bottom: clean(input?.bottom),
    left: clean(input?.left),
  };
}

export function sameInsets(left: ViewInsets, right: ViewInsets): boolean {
  return (
    left.top === right.top &&
    left.right === right.right &&
    left.bottom === right.bottom &&
    left.left === right.left
  );
}

export interface StageInsetsInput {
  active: boolean;
  desktop: boolean;
  top: number;
  dock: number;
  bottom: number;
}

export function computeStageInsets(
  { active, desktop, top, dock, bottom }: StageInsetsInput,
  extra: ViewInsets = EMPTY_INSETS,
): ViewInsets {
  if (!active) {
    return { ...EMPTY_INSETS };
  }
  const topGap = desktop ? 36 : 28;
  const dockInset = desktop && dock > 0 ? dock + 24 : 0;
  const bottomGap = desktop ? 24 : 32;
  return {
    top: top + topGap + extra.top,
    right: dockInset + extra.right,
    bottom: (bottom > 0 ? bottom + bottomGap : 0) + extra.bottom,
    left: extra.left,
  };
}
