import styled from '@emotion/styled';
import { media } from '@/styles/theme';

/** 중앙 정렬 max-width 컨테이너 */
export const PageContainer = styled.div<{ $narrow?: boolean }>`
  width: 100%;
  max-width: ${({ theme, $narrow }) => ($narrow ? '720px' : theme.layout.maxWidth)};
  margin: 0 auto;
  padding: 32px;

  ${media.mobile} {
    padding: 20px 16px;
  }
`;

/** 폼 페이지(로그인/회원가입/리뷰작성)용 중앙 정렬 래퍼 */
export const FormContainer = styled.div`
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
  padding: 80px 24px 48px;

  ${media.mobile} {
    padding: 40px 16px;
  }
`;
