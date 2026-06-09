import { useEffect, useState } from 'react';

/** 값이 delay(ms) 동안 안정되면 반영 — 검색 입력 throttle 용 */
export function useDebounce<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
