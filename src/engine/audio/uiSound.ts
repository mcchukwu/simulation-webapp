import { SFX_KINDS, type SfxKind } from './sfx';

export interface ClickDescriptor {
  tagName: string;
  href?: string | null;
  target?: string | null;
  download?: boolean;
  dataSfx?: string | null;
  role?: string | null;
  baseUrl: string;
}

const LINK_ROLES = new Set(['button', 'menuitem', 'option', 'tab', 'switch']);
const SFX_SET = new Set<string>(SFX_KINDS);

function isExternalHref(href: string, baseUrl: string): boolean {
  const trimmed = href.trim();
  if (trimmed === '' || trimmed.startsWith('#')) return false;
  try {
    const url = new URL(trimmed, baseUrl);
    const base = new URL(baseUrl);
    return url.origin !== base.origin || url.protocol !== base.protocol;
  } catch {
    return true;
  }
}

/** Maps a click target to its cue. Links that leave the site stay silent. */
export function soundForClick(descriptor: ClickDescriptor): SfxKind | null {
  const tag = descriptor.tagName.toUpperCase();
  const dataSfx = descriptor.dataSfx?.trim() ?? '';
  if (dataSfx === 'none') return null;
  if (SFX_SET.has(dataSfx)) return dataSfx as SfxKind;

  if (tag === 'A') {
    const href = descriptor.href;
    if (
      !href ||
      descriptor.download ||
      descriptor.target === '_blank' ||
      isExternalHref(href, descriptor.baseUrl)
    ) {
      return null;
    }
    return 'nav';
  }

  const role = descriptor.role ?? '';
  if (tag === 'BUTTON' || LINK_ROLES.has(role)) {
    if (role === 'switch') return 'toggle';
    return 'tap';
  }

  return null;
}
