import axios, { AxiosError } from 'axios';
import type { ApiError } from '@/types';

const TOKEN_KEY = 'domo.token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

// 요청 인터셉터 — 토큰 자동 주입
apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// 응답 인터셉터 — 에러를 ApiError 로 정규화
apiClient.interceptors.response.use(
  (res) => res,
  (error: AxiosError<{ code?: string; message?: string }>) => {
    if (error.response?.status === 401) {
      clearToken();
    }
    const normalized: ApiError = {
      status: error.response?.status ?? 0,
      code: error.response?.data?.code ?? (error.code === 'ECONNABORTED' ? 'TIMEOUT' : 'NETWORK'),
      message:
        error.response?.data?.message ??
        (error.code === 'ECONNABORTED'
          ? '요청 시간이 초과되었습니다.'
          : '네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.'),
    };
    return Promise.reject(normalized);
  },
);
