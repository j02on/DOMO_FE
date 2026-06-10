import styled from '@emotion/styled';
import { media } from '@/styles/theme';
import { LoadingDots } from '../common/LoadingDots';
import { EmptyState } from '../common/StateView';

interface Props {
  pros: string[];
  cons: string[];
  loading?: boolean;
  streaming?: boolean;
}

const Grid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-top: 28px;

  ${media.mobile} {
    grid-template-columns: 1fr;
  }
`;

const Box = styled.div`
  background: ${({ theme }) => theme.color.surfaceAlt};
  border-radius: ${({ theme }) => theme.radius.lg};
  padding: 22px 24px;
`;

const Heading = styled.h3<{ $tone: 'pros' | 'cons' }>`
  font-size: ${({ theme }) => theme.font.size.lg};
  font-weight: ${({ theme }) => theme.font.weight.bold};
  color: ${({ theme, $tone }) => ($tone === 'pros' ? theme.color.prosHeading : theme.color.consHeading)};
  margin-bottom: 14px;
`;

const List = styled.ul`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const Item = styled.li`
  position: relative;
  padding-left: 18px;
  font-size: ${({ theme }) => theme.font.size.base};
  line-height: 1.55;
  color: ${({ theme }) => theme.color.text};
  &::before {
    content: '•';
    position: absolute;
    left: 4px;
    color: ${({ theme }) => theme.color.textMuted};
  }
`;

function Column({ tone, title, items, loading }: { tone: 'pros' | 'cons'; title: string; items: string[]; loading?: boolean }) {
  return (
    <Box>
      <Heading $tone={tone}>{title}</Heading>
      {loading && items.length === 0 ? (
        <LoadingDots />
      ) : (
        <List>
          {items.map((line, i) => (
            <Item key={i}>{line}</Item>
          ))}
        </List>
      )}
    </Box>
  );
}

/** AI 3줄 장단점 자동 요약 (README 기능 4) */
export function ProsConsSummary({ pros, cons, loading }: Props) {
  if (!loading && pros.length === 0 && cons.length === 0) {
    return <EmptyState title="아직 데이터가 없다" description="리뷰가 쌓이면 장단점 3줄 요약이 표시돼요." />;
  }
  return (
    <Grid>
      <Column tone="pros" title="장점" items={pros} loading={loading} />
      <Column tone="cons" title="단점" items={cons} loading={loading} />
    </Grid>
  );
}
