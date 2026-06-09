import { useCallback, useState } from 'react';
import { MAX_RECENT_SEARCH, RECENT_SEARCH_KEY } from '@/constants';

function read(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCH_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

/** 최근 검색어 — localStorage 영속, 최신순 maxN 유지 */
export function useRecentSearch() {
  const [items, setItems] = useState<string[]>(read);

  const persist = useCallback((next: string[]) => {
    setItems(next);
    localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(next));
  }, []);

  const add = useCallback(
    (term: string) => {
      const t = term.trim();
      if (!t) return;
      persist([t, ...read().filter((x) => x !== t)].slice(0, MAX_RECENT_SEARCH));
    },
    [persist],
  );

  const remove = useCallback((term: string) => persist(read().filter((x) => x !== term)), [persist]);
  const clear = useCallback(() => persist([]), [persist]);

  return { items, add, remove, clear };
}
