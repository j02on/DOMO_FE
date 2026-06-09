import styled from '@emotion/styled';
import { Logo } from '../layout/Logo';

export const AuthShell = styled.div`
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
  padding: 72px 24px 48px;

  @media (max-width: 600px) {
    padding: 40px 16px;
  }
`;

export const AuthHeading = styled.h1`
  margin-top: 16px;
  font-size: ${({ theme }) => theme.font.size.lg};
  font-weight: ${({ theme }) => theme.font.weight.bold};
`;

export const AuthDesc = styled.p`
  margin-top: 4px;
  font-size: ${({ theme }) => theme.font.size.sm};
  color: ${({ theme }) => theme.color.textMuted};
`;

export const Field = styled.div`
  margin-top: 24px;
`;

export const FieldLabel = styled.label`
  display: block;
  margin-bottom: 10px;
  font-size: ${({ theme }) => theme.font.size.md};
  font-weight: ${({ theme }) => theme.font.weight.semibold};
`;

export const FieldHint = styled.p<{ $error?: boolean }>`
  margin-top: 6px;
  font-size: ${({ theme }) => theme.font.size.xs};
  color: ${({ theme, $error }) => ($error ? theme.color.danger : theme.color.textMuted)};
`;

export const InlineActions = styled.div`
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
`;

export const SubmitWrap = styled.div`
  margin-top: 48px;
`;

export const SwitchLink = styled.p`
  margin-top: 20px;
  text-align: center;
  font-size: ${({ theme }) => theme.font.size.sm};
  color: ${({ theme }) => theme.color.textMuted};
  a {
    color: ${({ theme }) => theme.color.primaryActive};
    font-weight: ${({ theme }) => theme.font.weight.semibold};
  }
`;

export function AuthLogo() {
  return <Logo size={28} to="/" />;
}
