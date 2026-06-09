import styled from '@emotion/styled';
import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
  rightSlot?: ReactNode;
}

const Wrap = styled.div<{ $invalid: boolean }>`
  display: flex;
  align-items: center;
  gap: 8px;
  height: 56px;
  padding: 0 18px;
  background: ${({ theme }) => theme.color.inputBg};
  border: 1.5px solid ${({ theme, $invalid }) => ($invalid ? theme.color.danger : 'transparent')};
  border-radius: ${({ theme }) => theme.radius.md};
  transition: border-color 0.15s ease, background 0.15s ease;

  &:focus-within {
    border-color: ${({ theme, $invalid }) => ($invalid ? theme.color.danger : theme.color.primary)};
    background: ${({ theme }) => theme.color.surface};
  }
`;

const StyledInput = styled.input`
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

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { invalid = false, rightSlot, className, ...rest },
  ref,
) {
  return (
    <Wrap $invalid={invalid} className={className}>
      <StyledInput ref={ref} {...rest} />
      {rightSlot}
    </Wrap>
  );
});
