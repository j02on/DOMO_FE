import styled from '@emotion/styled';
import type { ReviewSort } from '@/types';
import { REVIEW_SORTS } from '@/constants';

const Tabs = styled.div`
  display: inline-flex;
  gap: 6px;
`;

const Tab = styled.button<{ $active: boolean }>`
  height: 32px;
  padding: 0 14px;
  border-radius: ${({ theme }) => theme.radius.pill};
  font-size: ${({ theme }) => theme.font.size.sm};
  font-weight: ${({ theme }) => theme.font.weight.medium};
  background: ${({ theme, $active }) => ($active ? theme.color.text : theme.color.inputBg)};
  color: ${({ theme, $active }) => ($active ? theme.color.white : theme.color.textSub)};
  transition: background 0.15s ease, color 0.15s ease;
  &:hover {
    background: ${({ theme, $active }) => ($active ? theme.color.text : theme.color.primarySofter)};
  }
`;

interface Props {
  value: ReviewSort;
  onChange: (sort: ReviewSort) => void;
}

export function SortTabs({ value, onChange }: Props) {
  return (
    <Tabs role="tablist">
      {REVIEW_SORTS.map((s) => (
        <Tab
          key={s.key}
          role="tab"
          aria-selected={value === s.key}
          $active={value === s.key}
          onClick={() => onChange(s.key)}
        >
          {s.label}
        </Tab>
      ))}
    </Tabs>
  );
}
