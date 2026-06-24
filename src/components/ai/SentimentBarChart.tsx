import styled from '@emotion/styled';
import { useTheme } from '@emotion/react';
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState } from '../common/StateView';

interface Props {
  positiveRate: number;
  neutralRate: number;
  negativeRate: number;
  total: number;
}

const Block = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
`;

const Summary = styled.div`
  text-align: center;
  min-width: 84px;
`;

const Big = styled.div`
  font-size: ${({ theme }) => theme.font.size['2xl']};
  font-weight: ${({ theme }) => theme.font.weight.extrabold};
`;

const Total = styled.div`
  margin-top: 2px;
  font-size: ${({ theme }) => theme.font.size.sm};
  color: ${({ theme }) => theme.color.textMuted};
`;

const Rates = styled.div`
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: ${({ theme }) => theme.font.size.xs};
  color: ${({ theme }) => theme.color.textSub};
`;

const RateRow = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 10px;
`;

const Note = styled.div`
  margin-top: 10px;
  font-size: ${({ theme }) => theme.font.size.xs};
  color: ${({ theme }) => theme.color.textMuted};
  line-height: 1.4;
`;

/** 리뷰 문장 내용 기준 긍정/중립/부정 비율 시각화 */
export function SentimentBarChart({
  positiveRate,
  neutralRate,
  negativeRate,
  total,
}: Props) {
  if (total === 0) {
    return (
      <EmptyState
        title="아직 데이터가 없다"
        description="리뷰가 쌓이면 긍정/부정 비율이 표시돼요."
      />
    );
  }
  const theme = useTheme();
  const data = [
    { name: '긍정', value: positiveRate, fill: theme.color.positive },
    { name: '중립', value: neutralRate, fill: theme.color.histogramSoft },
    { name: '부정', value: negativeRate, fill: theme.color.negative },
  ];

  return (
    <Block>
      <Summary>
        <Big>{positiveRate}%</Big>
        <Total>총 {total}건</Total>
        <Rates>
          <RateRow>
            <span>긍정</span>
            <strong>{positiveRate}%</strong>
          </RateRow>
          <RateRow>
            <span>중립</span>
            <strong>{neutralRate}%</strong>
          </RateRow>
          <RateRow>
            <span>부정</span>
            <strong>{negativeRate}%</strong>
          </RateRow>
        </Rates>
      </Summary>
      <div style={{ width: 180, height: 130 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 22, right: 8, left: 8, bottom: 4 }}
            barCategoryGap="28%"
          >
            <XAxis
              dataKey="name"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: theme.color.textSub }}
            />
            <YAxis hide domain={[0, 100]} />
            <Bar dataKey="value" radius={[6, 6, 4, 4]} isAnimationActive>
              <LabelList
                dataKey="value"
                position="top"
                formatter={(v: number) => `${v}%`}
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  fill: theme.color.text,
                }}
              />
              {data.map((d) => (
                <Cell key={d.name} fill={d.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <Note>리뷰 문장 안의 표현을 보고 긍정·중립·부정으로 나눠요.</Note>
    </Block>
  );
}
