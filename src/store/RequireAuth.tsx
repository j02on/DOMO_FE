import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { CenteredSpinner } from '@/components/common/Spinner';

/** 인증이 필요한 라우트 보호 — 미인증 시 로그인으로 리다이렉트하고 원래 위치를 state 로 전달 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated, isReady } = useAuth();
  const location = useLocation();

  if (!isReady) {
    return <CenteredSpinner label="로그인 상태를 확인하는 중..." />;
  }
  if (!isAuthenticated) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }
  return <>{children}</>;
}
