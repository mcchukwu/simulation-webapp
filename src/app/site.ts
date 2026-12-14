export const SITE_NAME = 'Simulation Lab';

export const REPOSITORY_URL = 'https://github.com/mcchukwu/simulation-webapp';

/** The docs ship with the repository, not as pages of the app. */
export const CONTRIBUTING_URL = `${REPOSITORY_URL}/blob/main/CONTRIBUTING.md`;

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
