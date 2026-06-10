import { lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { RootLayout } from './components/layout/RootLayout';
import { RouteFallback } from './components/common/RouteFallback';
import { RequireAuth } from './store/RequireAuth';
import { GuestOnly } from './store/GuestOnly';

// 코드 스플리팅 — 각 페이지를 별도 청크로 분리 (초기 번들 최소화)
const Landing = lazy(() => import('./pages/Landing'));
const Login = lazy(() => import('./pages/Login'));
const Signup = lazy(() => import('./pages/Signup'));
const RoomList = lazy(() => import('./pages/RoomList'));
const RoomDetail = lazy(() => import('./pages/RoomDetail'));
const ReviewWrite = lazy(() => import('./pages/ReviewWrite'));
const NotFound = lazy(() => import('./pages/NotFound'));

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      {
        index: true,
        element: (
          <GuestOnly>
            <Landing />
          </GuestOnly>
        ),
      },
      {
        path: 'login',
        element: (
          <GuestOnly>
            <Login />
          </GuestOnly>
        ),
      },
      {
        path: 'signup',
        element: (
          <GuestOnly>
            <Signup />
          </GuestOnly>
        ),
      },
      {
        path: 'rooms',
        element: (
          <RequireAuth>
            <RoomList />
          </RequireAuth>
        ),
      },
      {
        path: 'rooms/:roomId',
        element: (
          <RequireAuth>
            <RoomDetail />
          </RequireAuth>
        ),
      },
      {
        path: 'rooms/:roomId/review',
        element: (
          <RequireAuth>
            <ReviewWrite />
          </RequireAuth>
        ),
      },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

export { RouteFallback };
