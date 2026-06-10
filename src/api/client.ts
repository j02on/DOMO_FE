import axios, { AxiosError } from 'axios';
import type { ApiError } from '@/types';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout: 15_000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

const refreshClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout: 15_000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// 응답 인터셉터 — 에러를 ApiError 로 정규화
apiClient.interceptors.response.use(
  (res) => res,
  (error: AxiosError<{ code?: string; message?: string }>) => {
    const originalRequest = error.config;
    const requestUrl = originalRequest?.url ?? '';
    const canRefresh =
      !requestUrl.includes('/api/auth/login') &&
      !requestUrl.includes('/api/auth/signup') &&
      !requestUrl.includes('/api/auth/email-code') &&
      !requestUrl.includes('/api/auth/verify-code');

    if (
      error.response?.status === 401 &&
      canRefresh &&
      originalRequest &&
      !(originalRequest as { _retry?: boolean })._retry
    ) {
      const request = originalRequest as typeof originalRequest & { _retry?: boolean };
      request._retry = true;
      return refreshClient
        .post('/api/auth/refresh')
        .then(() => apiClient.request(request))
        .catch(() => {
          window.dispatchEvent(new Event('domo:auth-expired'));
          return Promise.reject(normalizedError(error));
        });
    }
    return Promise.reject(normalizedError(error));
  },
);

function normalizedError(error: AxiosError<{ code?: string; message?: string }>): ApiError {
  return {
    status: error.response?.status ?? 0,
    code: error.response?.data?.code ?? (error.code === 'ECONNABORTED' ? 'TIMEOUT' : 'NETWORK'),
    message:
      error.response?.data?.message ??
      (error.code === 'ECONNABORTED'
        ? '요청 시간이 초과되었습니다.'
        : '네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.'),
  };
}
