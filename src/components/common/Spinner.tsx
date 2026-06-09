import styled from '@emotion/styled';

export const Spinner = styled.span<{ size?: number }>`
  display: inline-block;
  width: ${({ size = 28 }) => size}px;
  height: ${({ size = 28 }) => size}px;
  border: 3px solid ${({ theme }) => theme.color.primarySoft};
  border-top-color: ${({ theme }) => theme.color.primary};
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
`;

const CenterWrap = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 48px 0;
  color: ${({ theme }) => theme.color.textMuted};
  font-size: ${({ theme }) => theme.font.size.sm};
`;

export function CenteredSpinner({ label }: { label?: string }) {
  return (
    <CenterWrap>
      <Spinner />
      {label && <span>{label}</span>}
    </CenterWrap>
  );
}
