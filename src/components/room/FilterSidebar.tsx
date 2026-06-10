import styled from '@emotion/styled';
import type { Gender } from '@/types';
import { media } from '@/styles/theme';

const Aside = styled.aside`
  width: ${({ theme }) => theme.layout.sidebarWidth};
  flex-shrink: 0;
  padding: 8px 24px 24px 0;
  border-right: 1px solid ${({ theme }) => theme.color.border};

  ${media.tablet} {
    width: 100%;
    border-right: none;
    border-bottom: 1px solid ${({ theme }) => theme.color.border};
    padding: 0 0 16px;
  }
`;

const Title = styled.h2`
  font-size: ${({ theme }) => theme.font.size.lg};
  font-weight: ${({ theme }) => theme.font.weight.bold};
  margin-bottom: 24px;
`;

const Options = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;

  ${media.tablet} {
    flex-direction: row;
  }
`;

const Option = styled.label`
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  font-size: ${({ theme }) => theme.font.size.base};
  user-select: none;
`;

const Radio = styled.span<{ $checked: boolean }>`
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${({ theme, $checked }) =>
    $checked ? theme.color.primary : theme.color.inputBg};
  border: 1.5px solid
    ${({ theme, $checked }) =>
      $checked ? theme.color.primary : theme.color.borderStrong};
  transition: all 0.15s ease;
  color: #fff;
  &::after {
    content: ${({ $checked }) => ($checked ? "'✓'" : "''")};
    font-size: 13px;
    font-weight: 700;
  }
`;

const GENDERS: { key: Gender; label: string }[] = [
  { key: 'male', label: '남자방' },
  { key: 'female', label: '여자방' },
];

interface FilterSidebarProps {
  value: Gender;
  onChange: (g: Gender) => void;
}

export function FilterSidebar({ value, onChange }: FilterSidebarProps) {
  return (
    <Aside>
      <Title>검색 필터</Title>
      <Options role="radiogroup" aria-label="성별 필터">
        {GENDERS.map((g) => (
          <Option key={g.key}>
            <input
              type="radio"
              name="gender"
              value={g.key}
              checked={value === g.key}
              onChange={() => onChange(g.key)}
              style={{ position: 'absolute', opacity: 0, width: 0, height: 0 }}
            />
            <Radio $checked={value === g.key} aria-hidden />
            {g.label}
          </Option>
        ))}
      </Options>
    </Aside>
  );
}
