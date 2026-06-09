import styled from '@emotion/styled';
import { css } from '@emotion/react';
import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
}

const sizeStyles = {
  sm: css`
    height: 34px;
    padding: 0 14px;
    font-size: 13px;
    border-radius: 999px;
  `,
  md: css`
    height: 44px;
    padding: 0 20px;
    font-size: 15px;
    border-radius: 12px;
  `,
  lg: css`
    height: 56px;
    padding: 0 24px;
    font-size: 16px;
    border-radius: 14px;
  `,
};

const Base = styled.button<{
  $variant: ButtonVariant;
  $size: ButtonSize;
  $fullWidth: boolean;
}>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-weight: ${({ theme }) => theme.font.weight.semibold};
  white-space: nowrap;
  transition: background 0.15s ease, opacity 0.15s ease, transform 0.05s ease;
  width: ${({ $fullWidth }) => ($fullWidth ? '100%' : 'auto')};
  ${({ $size }) => sizeStyles[$size]}

  ${({ $variant, theme }) => {
    switch ($variant) {
      case 'secondary':
        return css`
          background: ${theme.color.primarySoft};
          color: ${theme.color.primaryActive};
          &:hover:not(:disabled) {
            background: #ffe9b0;
          }
        `;
      case 'ghost':
        return css`
          background: transparent;
          color: ${theme.color.textSub};
          &:hover:not(:disabled) {
            background: ${theme.color.surfaceAlt};
          }
        `;
      case 'primary':
      default:
        return css`
          background: ${theme.color.primary};
          color: ${theme.color.white};
          &:hover:not(:disabled) {
            background: ${theme.color.primaryHover};
          }
        `;
    }
  }}

  &:active:not(:disabled) {
    transform: translateY(1px);
  }
  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
`;

const Spinner = styled.span`
  width: 16px;
  height: 16px;
  border: 2px solid currentColor;
  border-top-color: transparent;
  border-radius: 50%;
  animation: btn-spin 0.7s linear infinite;
  @keyframes btn-spin {
    to {
      transform: rotate(360deg);
    }
  }
`;

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  disabled,
  children,
  ...rest
}: ButtonProps) {
  return (
    <Base
      $variant={variant}
      $size={size}
      $fullWidth={fullWidth}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && <Spinner />}
      {children}
    </Base>
  );
}
