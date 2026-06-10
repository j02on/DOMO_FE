import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { CenteredSpinner } from '@/components/common/Spinner';

export function GuestOnly({ children }: { children: ReactNode }) {
  const { isAuthenticated, isReady } = useAuth();

  if (!isReady) {
    return <CenteredSpinner label="상태를 불러오는 중..." />;
  }
  if (isAuthenticated) {
    return <Navigate to="/rooms" replace />;
  }
  return <>{children}</>;
}
