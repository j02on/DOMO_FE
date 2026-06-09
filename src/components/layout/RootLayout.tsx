import { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import styled from '@emotion/styled';
import { Header } from './Header';
import { Splash } from './Splash';
import { RouteFallback } from '../common/RouteFallback';

const Main = styled.main`
  min-height: calc(100vh - ${({ theme }) => theme.layout.headerHeight});
`;

const SPLASH_KEY = 'domo.splashSeen';

export function RootLayout() {
  // 세션당 1회만 스플래시 노출
  const [showSplash, setShowSplash] = useState(() => !sessionStorage.getItem(SPLASH_KEY));
  const [leaving, setLeaving] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    if (!showSplash) return;
    const leave = setTimeout(() => setLeaving(true), 1600);
    const done = setTimeout(() => {
      setShowSplash(false);
      sessionStorage.setItem(SPLASH_KEY, '1');
    }, 2050);
    return () => {
      clearTimeout(leave);
      clearTimeout(done);
    };
  }, [showSplash]);

  // 페이지 전환 시 스크롤 상단 이동
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      {showSplash && <Splash leaving={leaving} />}
      <Header />
      <Main>
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </Main>
    </>
  );
}
