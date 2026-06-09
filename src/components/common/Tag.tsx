import styled from '@emotion/styled';
import { css } from '@emotion/react';
import type { RoomTag } from '@/types';

const Chip = styled.span<{ $tone: RoomTag['tone'] }>`
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 10px;
  border-radius: ${({ theme }) => theme.radius.pill};
  font-size: ${({ theme }) => theme.font.size.xs};
  font-weight: ${({ theme }) => theme.font.weight.semibold};
  white-space: nowrap;

  ${({ $tone, theme }) =>
    $tone === 'filled'
      ? css`
          background: ${theme.color.primary};
          color: ${theme.color.white};
        `
      : css`
          background: ${theme.color.primarySoft};
          color: ${theme.color.primaryActive};
        `}
`;

export function Tag({ label, tone }: RoomTag) {
  return <Chip $tone={tone}>{label}</Chip>;
}

export const TagList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;
