import styled from '@emotion/styled';

const Circle = styled.div<{ $size: number }>`
  width: ${({ $size }) => $size}px;
  height: ${({ $size }) => $size}px;
  border-radius: 50%;
  background: ${({ theme }) => theme.color.surfaceAlt};
  border: 1px solid ${({ theme }) => theme.color.border};
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: ${({ $size }) => $size * 0.42}px;
  font-weight: ${({ theme }) => theme.font.weight.semibold};
  color: ${({ theme }) => theme.color.textMuted};
  overflow: hidden;
  flex-shrink: 0;
`;

interface AvatarProps {
  name?: string;
  src?: string | null;
  size?: number;
}

export function Avatar({ name, src, size = 40 }: AvatarProps) {
  if (src) {
    return (
      <Circle $size={size}>
        <img src={src} alt={name ?? ''} width={size} height={size} />
      </Circle>
    );
  }
  return <Circle $size={size}>{name ? name.charAt(0) : ''}</Circle>;
}
