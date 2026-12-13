/** Which primary destination the current route belongs to. */
export type NavigationSection = 'home' | 'explore';

export function navigationSection(pathname: string): NavigationSection | null {
  if (pathname === '/') {
    return 'home';
  }
  if (pathname === '/explore' || pathname.startsWith('/category/')) {
    return 'explore';
  }
  return null;
}
