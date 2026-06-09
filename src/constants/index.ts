export const EMAIL_DOMAIN = '@dsm.hs.kr';

export const ROUTES = {
  home: '/',
  login: '/login',
  signup: '/signup',
  rooms: '/rooms',
  room: (id: string) => `/rooms/${id}`,
  reviewWrite: (id: string) => `/rooms/${id}/review`,
} as const;

export const RECENT_SEARCH_KEY = 'domo.recentSearch';
export const MAX_RECENT_SEARCH = 8;

export const REVIEW_SORTS = [
  { key: 'recent', label: '최신순' },
  { key: 'oldest', label: '오래된순' },
  { key: 'popular', label: '인기순' },
] as const;

export const isDsmEmail = (email: string) => email.trim().toLowerCase().endsWith(EMAIL_DOMAIN);
