import styled from '@emotion/styled';
import { Link } from 'react-router-dom';

interface LogoProps {
  size?: number;
  /** white: 스플래시용 흰색 텍스트 */
  variant?: 'default' | 'white';
  to?: string;
}

const Wrap = styled(Link)<{ $size: number }>`
  display: inline-flex;
  align-items: center;
  gap: ${({ $size }) => $size * 0.28}px;
  user-select: none;
`;

const Mark = styled.svg<{ $size: number }>`
  width: ${({ $size }) => $size * 1.1}px;
  height: ${({ $size }) => $size * 1.1}px;
  flex-shrink: 0;
`;

const Text = styled.span<{ $size: number; $variant: 'default' | 'white' }>`
  font-size: ${({ $size }) => $size}px;
  font-weight: ${({ theme }) => theme.font.weight.extrabold};
  letter-spacing: 0.5px;
  color: ${({ theme, $variant }) => ($variant === 'white' ? theme.color.white : theme.color.primary)};
`;

export function Logo({ size = 24, variant = 'default', to = '/' }: LogoProps) {
  const plusColor = variant === 'white' ? '#A9E07A' : '#9BD35A';
  return (
    <Wrap to={to} $size={size} aria-label="DOMO 홈">
      <Mark $size={size} viewBox="0 0 32 32" fill="none">
        <g transform="rotate(14 16 16)">
          <rect x="13.2" y="5.5" width="5.6" height="21" rx="2.8" fill={plusColor} />
          <rect x="5.5" y="13.2" width="21" height="5.6" rx="2.8" fill={plusColor} />
        </g>
      </Mark>
      <Text $size={size} $variant={variant}>
        DOMO
      </Text>
    </Wrap>
  );
}
