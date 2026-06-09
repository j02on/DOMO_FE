import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { authApi } from '@/api/authApi';
import { useAuth } from '@/store/AuthContext';
import { useToast } from '@/components/common/Toast';
import { Input } from '@/components/common/Input';
import { PasswordInput } from '@/components/common/PasswordInput';
import { Button } from '@/components/common/Button';
import {
  AuthShell,
  AuthHeading,
  AuthDesc,
  AuthLogo,
  Field,
  FieldLabel,
  FieldHint,
  SubmitWrap,
  SwitchLink,
} from '@/components/auth/AuthForm';
import { isDsmEmail, ROUTES } from '@/constants';
import type { ApiError } from '@/types';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState(false);

  const emailInvalid = touched && !isDsmEmail(email);

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: (auth) => {
      login(auth);
      toast.success('로그인되었습니다.');
      const from = (location.state as { from?: Location })?.from?.pathname ?? ROUTES.rooms;
      navigate(from, { replace: true });
    },
    onError: (err: ApiError) => toast.error(err.message),
  });

  const canSubmit = isDsmEmail(email) && password.length > 0 && !loginMutation.isPending;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!isDsmEmail(email) || !password) return;
    loginMutation.mutate({ email, password });
  }

  return (
    <AuthShell>
      <AuthLogo />
      <AuthHeading>학교 계정으로 로그인하기</AuthHeading>
      <AuthDesc>DSM 계정으로만 로그인할 수 있습니다.</AuthDesc>

      <form onSubmit={handleSubmit} noValidate>
        <Field>
          <FieldLabel htmlFor="email">이메일</FieldLabel>
          <Input
            id="email"
            type="email"
            placeholder="이메일을 입력하세요"
            value={email}
            invalid={emailInvalid}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setTouched(true)}
            autoComplete="email"
          />
          {emailInvalid && <FieldHint $error>DSM 계정(@dsm.hs.kr)을 입력해 주세요.</FieldHint>}
        </Field>

        <Field>
          <FieldLabel htmlFor="password">비밀번호</FieldLabel>
          <PasswordInput
            id="password"
            placeholder="비밀번호를 입력하세요"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </Field>

        <SubmitWrap>
          <Button type="submit" size="lg" fullWidth disabled={!canSubmit} loading={loginMutation.isPending}>
            로그인
          </Button>
        </SubmitWrap>
      </form>

      <SwitchLink>
        아직 계정이 없으신가요? <Link to={ROUTES.signup}>회원가입</Link>
      </SwitchLink>
    </AuthShell>
  );
}
