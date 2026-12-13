export const SITE_NAME = 'Simulation Lab';

/** Placeholder until the repository is public. */
export const REPOSITORY_URL = 'https://github.com';

export type SocialName = 'GitHub' | 'X' | 'YouTube' | 'Facebook' | 'Instagram' | 'TikTok';

/** Placeholders until the project has real handles. */
export const SOCIAL_LINKS: readonly { name: SocialName; url: string }[] = [
  { name: 'GitHub', url: REPOSITORY_URL },
  { name: 'X', url: 'https://x.com/' },
  { name: 'YouTube', url: 'https://youtube.com/' },
  { name: 'Facebook', url: 'https://facebook.com/' },
  { name: 'Instagram', url: 'https://instagram.com/' },
  { name: 'TikTok', url: 'https://tiktok.com/' },
];
