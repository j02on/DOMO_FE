import styled from '@emotion/styled';
import type { KeywordExtract as Keyword } from '@/types';
import { EmptyState } from '../common/StateView';

interface Props {
  keywords: Keyword[];
}

const Section = styled.div`
  margin-top: 28px;
`;

const Title = styled.h2`
  font-size: ${({ theme }) => theme.font.size.xl};
  font-weight: ${({ theme }) => theme.font.weight.bold};
  margin-bottom: 16px;
`;

const List = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
  background: ${({ theme }) => theme.color.surfaceAlt};
  border-radius: ${({ theme }) => theme.radius.md};
`;

const KeywordChip = styled.span`
  flex-shrink: 0;
  min-width: 64px;
  padding: 4px 12px;
  text-align: center;
  background: ${({ theme }) => theme.color.primary};
  color: #fff;
  border-radius: ${({ theme }) => theme.radius.pill};
  font-size: ${({ theme }) => theme.font.size.sm};
  font-weight: ${({ theme }) => theme.font.weight.semibold};
`;

const Quote = styled.p`
  font-size: ${({ theme }) => theme.font.size.base};
  color: ${({ theme }) => theme.color.textSub};
  &::before {
    content: '“';
  }
  &::after {
    content: '”';
  }
`;

/** 키워드별 리뷰 문장 추출 (README 기능 5) */
export function KeywordExtractList({ keywords }: Props) {
  if (keywords.length === 0) {
    return <EmptyState title="아직 데이터가 없다" description="리뷰가 쌓이면 키워드별 문장 추출이 표시돼요." />;
  }
  return (
    <Section>
      <Title>키워드별 리뷰</Title>
      <List>
        {keywords.slice(0, 5).map((k, i) => (
          <Row key={`${k.keyword}-${i}`}>
            <KeywordChip>{k.keyword}</KeywordChip>
            <Quote>{k.quote}</Quote>
          </Row>
        ))}
      </List>
    </Section>
  );
}
