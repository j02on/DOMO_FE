import styled from '@emotion/styled';
import { useLocation, useNavigate } from 'react-router-dom';
import { Logo } from './Logo';
import { Button } from '../common/Button';
import { useAuth } from '@/store/AuthContext';
import { media } from '@/styles/theme';

const Bar = styled.header`
  position: sticky;
  top: 0;
  z-index: ${({ theme }) => theme.zIndex.header};
  height: ${({ theme }) => theme.layout.headerHeight};
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 32px;
  background: ${({ theme }) => theme.color.surface};
  border-bottom: 1px solid ${({ theme }) => theme.color.border};

  ${media.mobile} {
    padding: 0 16px;
  }
`;

const Right = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const UserName = styled.span`
  font-size: ${({ theme }) => theme.font.size.sm};
  font-weight: ${({ theme }) => theme.font.weight.medium};
  color: ${({ theme }) => theme.color.textSub};
  ${media.mobile} {
    display: none;
  }
`;

export function Header() {
  const { isAuthenticated, user, logout, isReady } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // 로그인/회원가입 페이지에서는 우측 인증 버튼 숨김 (디자인 p3/p4)
  const isAuthPage = pathname === '/login' || pathname === '/signup';

  return (
    <Bar>
      <Logo size={24} />
      {!isAuthPage && isReady && (
        <Right>
          {isAuthenticated ? (
            <>
              <UserName>{user?.name}님</UserName>
              <Button variant="secondary" size="sm" onClick={logout}>
                로그아웃
              </Button>
            </>
          ) : (
            <>
              <Button variant="primary" size="sm" onClick={() => navigate('/login')}>
                로그인
              </Button>
              <Button variant="secondary" size="sm" onClick={() => navigate('/signup')}>
                회원가입
              </Button>
            </>
          )}
        </Right>
      )}
    </Bar>
  );
}
