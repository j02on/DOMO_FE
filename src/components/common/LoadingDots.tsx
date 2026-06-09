import styled from '@emotion/styled';

/** 스플래시/AI 스트리밍 대기 표시 — 디자인의 점 3개 로딩 모티프 */
const Wrap = styled.div`
  display: inline-flex;
  gap: 8px;
`;

const Dot = styled.span<{ $delay: number; $color?: string }>`
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: ${({ theme, $color }) => $color ?? theme.color.primary};
  animation: dot-bounce 1.2s ease-in-out infinite;
  animation-delay: ${({ $delay }) => $delay}s;

  @keyframes dot-bounce {
    0%,
    80%,
    100% {
      transform: scale(0.6);
      opacity: 0.5;
    }
    40% {
      transform: scale(1);
      opacity: 1;
    }
  }
`;

export function LoadingDots({ color }: { color?: string }) {
  return (
    <Wrap aria-label="로딩 중">
      <Dot $delay={0} $color={color} />
      <Dot $delay={0.15} $color={color} />
      <Dot $delay={0.3} $color={color} />
    </Wrap>
  );
}
