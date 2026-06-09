import styled from '@emotion/styled';
import { Logo } from './Logo';
import { LoadingDots } from '../common/LoadingDots';

const Screen = styled.div<{ $leaving: boolean }>`
  position: fixed;
  inset: 0;
  z-index: ${({ theme }) => theme.zIndex.modal + 1};
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
  background: ${({ theme }) => theme.color.accentBg};
  transition: opacity 0.4s ease;
  opacity: ${({ $leaving }) => ($leaving ? 0 : 1)};
  pointer-events: ${({ $leaving }) => ($leaving ? 'none' : 'auto')};
`;

const Sub = styled.p`
  font-size: ${({ theme }) => theme.font.size.md};
  font-weight: ${({ theme }) => theme.font.weight.medium};
  color: #8a6d1e;
`;

/** 디자인 p2 — 첫 진입 스플래시. "잠시 후 화면이 전환됩니다" + 점 로딩 */
export function Splash({ leaving }: { leaving: boolean }) {
  return (
    <Screen $leaving={leaving} aria-hidden={leaving}>
      <Logo size={44} variant="white" to="#" />
      <Sub>잠시 후 화면이 전환됩니다</Sub>
      <LoadingDots color="#F4A93C" />
    </Screen>
  );
}
