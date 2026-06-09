import { memo } from 'react';
import styled from '@emotion/styled';
import type { Review } from '@/types';
import { Avatar } from '../common/Avatar';
import { StarRating } from './StarRating';

const Wrap = styled.li`
  padding: 24px 0;
  border-bottom: 1px solid ${({ theme }) => theme.color.border};
`;

const Head = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const Name = styled.span`
  font-size: ${({ theme }) => theme.font.size.base};
  font-weight: ${({ theme }) => theme.font.weight.bold};
`;

const Content = styled.p`
  margin-top: 14px;
  font-size: ${({ theme }) => theme.font.size.base};
  line-height: 1.65;
  white-space: pre-wrap;
  word-break: break-word;
`;

const Foot = styled.div`
  display: flex;
  justify-content: flex-end;
  margin-top: 14px;
`;

const HelpfulBtn = styled.button<{ $active: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 12px;
  border-radius: ${({ theme }) => theme.radius.pill};
  font-size: ${({ theme }) => theme.font.size.sm};
  font-weight: ${({ theme }) => theme.font.weight.semibold};
  color: ${({ theme, $active }) => ($active ? theme.color.thumb : theme.color.textSub)};
  background: ${({ theme, $active }) => ($active ? theme.color.primarySofter : 'transparent')};
  transition: background 0.15s ease, color 0.15s ease;
  &:hover {
    background: ${({ theme }) => theme.color.surfaceAlt};
  }
  &:disabled {
    opacity: 0.6;
    cursor: default;
  }
`;

function ThumbsIcon({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill={active ? '#1753B0' : 'none'} stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M7 10v11M2 11h5v10H2zM7 10l4.2-7c.6-1 2.3-.5 2.3.6V8h5c1.2 0 2 1.1 1.7 2.2l-1.7 7.8c-.2.9-1 1.5-1.9 1.5H7" strokeLinejoin="round" />
    </svg>
  );
}

interface Props {
  review: Review;
  onHelpful: (id: string) => void;
  pending?: boolean;
}

function ReviewItemBase({ review, onHelpful, pending }: Props) {
  return (
    <Wrap>
      <Head>
        <Avatar name={review.authorName} src={review.authorAvatarUrl} size={36} />
        <Name>{review.authorName}</Name>
        <StarRating value={review.rating} size={18} />
      </Head>
      <Content>{review.content}</Content>
      <Foot>
        <HelpfulBtn
          $active={review.helpedByMe}
          disabled={pending}
          onClick={() => onHelpful(review.id)}
          aria-pressed={review.helpedByMe}
        >
          <ThumbsIcon active={review.helpedByMe} />
          도움돼요 {review.helpfulCount}
        </HelpfulBtn>
      </Foot>
    </Wrap>
  );
}

export const ReviewItem = memo(ReviewItemBase);
