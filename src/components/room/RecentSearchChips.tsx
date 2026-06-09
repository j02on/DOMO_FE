import styled from '@emotion/styled';

const Wrap = styled.div`
  margin-top: 16px;
`;

const Chips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
`;

const Chip = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 14px;
  background: ${({ theme }) => theme.color.inputBg};
  border-radius: ${({ theme }) => theme.radius.pill};
  font-size: ${({ theme }) => theme.font.size.sm};
  color: ${({ theme }) => theme.color.textSub};
  &:hover {
    background: ${({ theme }) => theme.color.primarySofter};
  }
`;

const Remove = styled.span`
  color: ${({ theme }) => theme.color.textMuted};
  font-size: 14px;
  line-height: 1;
  &:hover {
    color: ${({ theme }) => theme.color.danger};
  }
`;

const ClearAll = styled.button`
  display: block;
  margin: 10px auto 0;
  font-size: ${({ theme }) => theme.font.size.sm};
  color: ${({ theme }) => theme.color.textMuted};
  &:hover {
    color: ${({ theme }) => theme.color.textSub};
  }
`;

interface Props {
  items: string[];
  onSelect: (term: string) => void;
  onRemove: (term: string) => void;
  onClear: () => void;
}

export function RecentSearchChips({ items, onSelect, onRemove, onClear }: Props) {
  if (items.length === 0) return null;
  return (
    <Wrap>
      <Chips>
        {items.map((term) => (
          <Chip key={term} onClick={() => onSelect(term)}>
            {term}
            <Remove
              role="button"
              aria-label={`${term} 삭제`}
              onClick={(e) => {
                e.stopPropagation();
                onRemove(term);
              }}
            >
              ✕
            </Remove>
          </Chip>
        ))}
      </Chips>
      <ClearAll onClick={onClear}>전체 삭제</ClearAll>
    </Wrap>
  );
}
