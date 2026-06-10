import styled from '@emotion/styled';
import { type FormEvent } from 'react';

const Form = styled.form`
  position: relative;
  width: 100%;
`;

const Field = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  height: 56px;
  padding: 0 22px;
  background: ${({ theme }) => theme.color.inputBg};
  border: 1.5px solid transparent;
  border-radius: ${({ theme }) => theme.radius.pill};
  transition: border-color 0.15s ease, background 0.15s ease;
  &:focus-within {
    border-color: ${({ theme }) => theme.color.primary};
    background: ${({ theme }) => theme.color.surface};
  }
`;

const Icon = styled.svg`
  flex-shrink: 0;
  color: ${({ theme }) => theme.color.textMuted};
`;

const Input = styled.input`
  flex: 1;
  min-width: 0;
  height: 100%;
  border: none;
  background: transparent;
  font-size: ${({ theme }) => theme.font.size.base};
  &:focus {
    outline: none;
  }
`;

interface SearchBarProps {
  value: string;
  onChange: (v: string) => void;
  onSubmit?: (v: string) => void;
  onFocus?: () => void;
  placeholder?: string;
}

export function SearchBar({
  value,
  onChange,
  onSubmit,
  onFocus,
  placeholder = '방 이름, 호실, 키워드를 검색하세요...',
}: SearchBarProps) {
  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit?.(value);
  }
  return (
    <Form onSubmit={handleSubmit} role="search">
      <Field>
        <Icon width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="7" />
          <line x1="16.5" y1="16.5" x2="21" y2="21" strokeLinecap="round" />
        </Icon>
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={onFocus}
          placeholder={placeholder}
          aria-label="방 검색"
        />
      </Field>
    </Form>
  );
}
