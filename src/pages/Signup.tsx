import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
  InlineActions,
  SubmitWrap,
  SwitchLink,
} from '@/components/auth/AuthForm';
import { isDsmEmail, ROUTES } from '@/constants';
import type { ApiError } from '@/types';

export default function Signup() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [verified, setVerified] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [emailTouched, setEmailTouched] = useState(false);

  const emailInvalid = emailTouched && !isDsmEmail(email);

  // 인증코드 만료 카운트다운
  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const sendCode = useMutation({
    mutationFn: () => authApi.requestEmailCode(email),
    onSuccess: (res) => {
      setCountdown(res.ttl ?? 300);
      if (res.sent) {
        toast.success('인증코드를 전송했습니다.');
      } else {
        toast.show('SMTP 설정이 없어 현재는 서버 콘솔에만 인증코드가 출력됩니다.', 'info');
      }
    },
    onError: (err: ApiError) => toast.error(err.message),
  });

  const verify = useMutation({
    mutationFn: () => authApi.verifyCode(email, code),
    onSuccess: () => {
      setVerified(true);
      toast.success('이메일 인증이 완료되었습니다.');
    },
    onError: (err: ApiError) => toast.error(err.message),
  });

  const signup = useMutation({
    mutationFn: () => authApi.signup({ email, code, password }),
    onSuccess: (auth) => {
      login(auth);
      toast.success('회원가입이 완료되었습니다.');
      navigate(ROUTES.rooms, { replace: true });
    },
    onError: (err: ApiError) => toast.error(err.message),
  });

  const canSubmit =
    isDsmEmail(email) && code.length >= 4 && password.length >= 4 && !signup.isPending;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    signup.mutate();
  }

  const mm = String(Math.floor(countdown / 60)).padStart(2, '0');
  const ss = String(countdown % 60).padStart(2, '0');

  return (
    <AuthShell>
      <AuthLogo />
      <AuthHeading>학교 계정으로 회원가입하기</AuthHeading>
      <AuthDesc>DSM 계정으로만 가입할 수 있습니다.</AuthDesc>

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
            onBlur={() => setEmailTouched(true)}
            autoComplete="email"
          />
          {emailInvalid && <FieldHint $error>DSM 계정(@dsm.hs.kr)을 입력해 주세요.</FieldHint>}
          <InlineActions>
            <Button
              type="button"
              size="sm"
              disabled={!isDsmEmail(email) || sendCode.isPending}
              loading={sendCode.isPending}
              onClick={() => sendCode.mutate()}
            >
              {countdown > 0 ? '인증코드 재전송' : '인증코드 전송'}
            </Button>
          </InlineActions>
        </Field>

        <Field>
          <FieldLabel htmlFor="code">인증코드</FieldLabel>
          <Input
            id="code"
            inputMode="numeric"
            placeholder="인증코드를 입력하세요"
            value={code}
            disabled={verified}
            onChange={(e) => setCode(e.target.value)}
            rightSlot={
              countdown > 0 && !verified ? (
                <span style={{ color: '#FF4848', fontSize: 13, fontWeight: 600 }}>
                  {mm}:{ss}
                </span>
              ) : verified ? (
                <span style={{ color: '#34C759', fontSize: 13, fontWeight: 600 }}>인증완료</span>
              ) : null
            }
          />
          {!verified && countdown > 0 && (
            <InlineActions>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={code.length < 4 || verify.isPending}
                loading={verify.isPending}
                onClick={() => verify.mutate()}
              >
                인증 확인
              </Button>
            </InlineActions>
          )}
        </Field>

        <Field>
          <FieldLabel htmlFor="password">비밀번호</FieldLabel>
          <PasswordInput
            id="password"
            placeholder="비밀번호를 입력하세요"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
          />
        </Field>

        <SubmitWrap>
          <Button type="submit" size="lg" fullWidth disabled={!canSubmit} loading={signup.isPending}>
            회원가입
          </Button>
        </SubmitWrap>
      </form>

      <SwitchLink>
        이미 계정이 있으신가요? <Link to={ROUTES.login}>로그인</Link>
      </SwitchLink>
    </AuthShell>
  );
}
