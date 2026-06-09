import styled from '@emotion/styled';
import { useTheme } from '@emotion/react';
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, XAxis, YAxis } from 'recharts';

interface Props {
  positiveRate: number;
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

/** 긍정/부정 비율 시각화 (README 기능 3) */
export function SentimentBarChart({ positiveRate, negativeRate, total }: Props) {
  const theme = useTheme();
  const data = [
    { name: '긍정', value: positiveRate, fill: theme.color.positive },
    { name: '부정', value: negativeRate, fill: theme.color.negative },
  ];

  return (
    <Block>
      <Summary>
        <Big>{positiveRate}%</Big>
        <Total>총 {total}건</Total>
      </Summary>
      <div style={{ width: 130, height: 130 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 22, right: 8, left: 8, bottom: 4 }} barCategoryGap="28%">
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
                style={{ fontSize: 12, fontWeight: 700, fill: theme.color.text }}
              />
              {data.map((d) => (
                <Cell key={d.name} fill={d.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Block>
  );
}
