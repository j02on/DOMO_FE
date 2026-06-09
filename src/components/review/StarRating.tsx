import { useState } from 'react';
import styled from '@emotion/styled';

interface StarRatingProps {
  value: number; // 0~5 (소수 가능: 표시용)
  size?: number;
  /** 입력 모드 — 클릭으로 별점 선택 */
  editable?: boolean;
  onChange?: (value: number) => void;
}

const Row = styled.div<{ $editable: boolean }>`
  display: inline-flex;
  gap: 2px;
  cursor: ${({ $editable }) => ($editable ? 'pointer' : 'default')};
`;

const StarBtn = styled.button<{ $size: number; $editable: boolean }>`
  width: ${({ $size }) => $size}px;
  height: ${({ $size }) => $size}px;
  line-height: 0;
  pointer-events: ${({ $editable }) => ($editable ? 'auto' : 'none')};
`;

function Star({ fill, size }: { fill: number; size: number }) {
  // fill: 0(빈)~1(꽉) — 부분 채움 지원
  const id = `star-${Math.random().toString(36).slice(2)}`;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <defs>
        <linearGradient id={id}>
          <stop offset={`${fill * 100}%`} stopColor="#FFC83B" />
          <stop offset={`${fill * 100}%`} stopColor="#E3E3E3" />
        </linearGradient>
      </defs>
      <path
        d="M12 2.5l2.95 5.98 6.6.96-4.77 4.65 1.13 6.57L12 17.55 6.09 20.63l1.13-6.57L2.45 9.4l6.6-.96L12 2.5Z"
        fill={`url(#${id})`}
      />
    </svg>
  );
}

export function StarRating({ value, size = 18, editable = false, onChange }: StarRatingProps) {
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value;

  return (
    <Row
      $editable={editable}
      role={editable ? 'radiogroup' : 'img'}
      aria-label={`별점 ${value}점`}
      onMouseLeave={() => editable && setHover(null)}
    >
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, shown - (i - 1)));
        return (
          <StarBtn
            key={i}
            type="button"
            $size={size}
            $editable={editable}
            aria-label={`${i}점`}
            onMouseEnter={() => editable && setHover(i)}
            onClick={() => editable && onChange?.(i)}
          >
            <Star fill={editable ? (i <= shown ? 1 : 0) : fill} size={size} />
          </StarBtn>
        );
      })}
    </Row>
  );
}
