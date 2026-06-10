import styled from '@emotion/styled';
import { useTheme } from '@emotion/react';
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import type { RatingDistribution } from '@/types';
import { StarRating } from '../review/StarRating';

interface Props {
  rating: number;
  distribution: RatingDistribution[];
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

const Score = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: ${({ theme }) => theme.font.size['2xl']};
  font-weight: ${({ theme }) => theme.font.weight.extrabold};
`;

const Total = styled.div`
  margin-top: 2px;
  font-size: ${({ theme }) => theme.font.size.sm};
  color: ${({ theme }) => theme.color.textMuted};
`;

/** 별점 분포 히스토그램 — 최고 빈도 막대 강조 */
export function RatingHistogram({ rating, distribution, total }: Props) {
  const theme = useTheme();
  const max = Math.max(...distribution.map((d) => d.percentage));
  const data = distribution.map((d) => ({
    name: `${d.score}점`,
    value: d.percentage,
    highlight: d.percentage === max,
  }));

  return (
    <Block>
      <Summary>
        <Score>
          <StarRating value={rating} size={22} />
          {rating.toFixed(1)}
        </Score>
        <Total>총 {total}건</Total>
      </Summary>
      <div style={{ width: 240, height: 130 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 22, right: 8, left: 8, bottom: 4 }} barCategoryGap="22%">
            <XAxis
              dataKey="name"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: theme.color.textSub }}
            />
            <YAxis hide domain={[0, 100]} />
            <Bar dataKey="value" radius={[6, 6, 4, 4]} isAnimationActive>
              <LabelList
                dataKey="value"
                position="top"
                formatter={(v: number) => `${v}%`}
                style={{ fontSize: 11, fontWeight: 600, fill: theme.color.textSub }}
              />
              {data.map((d) => (
                <Cell key={d.name} fill={d.highlight ? theme.color.histogram : theme.color.histogramSoft} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Block>
  );
}
