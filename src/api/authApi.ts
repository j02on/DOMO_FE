import { apiClient } from './client';
import type { AuthResponse } from '@/types';

export interface SignupInput {
  email: string;
  code: string;
  password: string;
}
export interface LoginInput {
  email: string;
  password: string;
}

export const authApi = {
  requestEmailCode: (email: string) =>
    apiClient.post<{ sent: boolean; ttl: number }>('/api/auth/email-code', { email }).then((r) => r.data),

  verifyCode: (email: string, code: string) =>
    apiClient.post<{ verified: boolean }>('/api/auth/verify-code', { email, code }).then((r) => r.data),

  me: () => apiClient.get<{ user: AuthResponse['user'] }>('/api/auth/me').then((r) => r.data),

  signup: (input: SignupInput) =>
    apiClient.post<AuthResponse>('/api/auth/signup', input).then((r) => r.data),

  login: (input: LoginInput) =>
    apiClient.post<AuthResponse>('/api/auth/login', input).then((r) => r.data),
};
