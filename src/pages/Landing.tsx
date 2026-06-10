import styled from '@emotion/styled';
import { useNavigate } from 'react-router-dom';
import { Logo } from '@/components/layout/Logo';
import { Button } from '@/components/common/Button';
import { media } from '@/styles/theme';
import { ROUTES } from '@/constants';

const Hero = styled.section`
  position: relative;
  max-width: ${({ theme }) => theme.layout.maxWidth};
  margin: 0 auto;
  padding: 80px 32px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  gap: 32px;
  overflow: hidden;

  ${media.tablet} {
    grid-template-columns: 1fr;
    padding: 56px 24px;
  }
`;

const Left = styled.div`
  z-index: 1;
`;

const Title = styled.div`
  margin-bottom: 20px;
`;

const Lead = styled.h1`
  font-size: ${({ theme }) => theme.font.size['2xl']};
  font-weight: ${({ theme }) => theme.font.weight.bold};
  color: ${({ theme }) => theme.color.text};
  line-height: 1.4;
  ${media.mobile} {
    font-size: ${({ theme }) => theme.font.size.xl};
  }
`;

const Sub = styled.p`
  margin: 14px 0 32px;
  color: ${({ theme }) => theme.color.textSub};
  font-size: ${({ theme }) => theme.font.size.lg};
`;

const Actions = styled.div`
  display: flex;
  gap: 12px;
  ${media.mobile} {
    flex-direction: column;
  }
`;

const Visual = styled.div`
  position: relative;
  height: 380px;
  ${media.tablet} {
    height: 240px;
  }
`;

const Phone = styled.div`
  position: absolute;
  border-radius: 32px;
  background: linear-gradient(160deg, #fff7e0, #ffe7a6);
  box-shadow: ${({ theme }) => theme.shadow.lg};
  border: 6px solid #2c2c2e;
`;

const PhoneBack = styled(Phone)`
  width: 200px;
  height: 400px;
  right: 180px;
  top: 0;
  transform: rotate(-12deg);
  ${media.tablet} {
    width: 130px;
    height: 260px;
    right: 55%;
  }
`;

const PhoneFront = styled(Phone)`
  width: 210px;
  height: 420px;
  right: 40px;
  top: 10px;
  ${media.tablet} {
    width: 140px;
    height: 280px;
    right: 12%;
  }
`;

const Blob = styled.span<{ $size: number; $left: number; $bottom: number; $opacity: number }>`
  position: absolute;
  width: ${({ $size }) => $size}px;
  height: ${({ $size }) => $size}px;
  left: ${({ $left }) => $left}px;
  bottom: ${({ $bottom }) => $bottom}px;
  border-radius: 50%;
  background: ${({ theme }) => theme.color.primary};
  opacity: ${({ $opacity }) => $opacity};
`;

export default function Landing() {
  const navigate = useNavigate();
  return (
    <Hero>
      <Blob $size={220} $left={-40} $bottom={-60} $opacity={0.18} />
      <Blob $size={120} $left={120} $bottom={40} $opacity={0.28} />
      <Blob $size={60} $left={90} $bottom={150} $opacity={0.4} />
      <Left>
        <Title>
          <Logo size={48} to="#" />
        </Title>
        <Lead>DOMO에서 기숙사 방 리뷰를 확인해 보세요!</Lead>
        <Sub>AI가 수많은 리뷰를 분석해 핵심만 요약해 드려요.</Sub>
        <Actions>
          <Button size="lg" onClick={() => navigate(ROUTES.login)}>
            로그인하고 보기
          </Button>
          <Button size="lg" variant="secondary" onClick={() => navigate(ROUTES.signup)}>
            회원가입
          </Button>
        </Actions>
      </Left>
      <Visual aria-hidden>
        <PhoneBack />
        <PhoneFront />
      </Visual>
    </Hero>
  );
}
