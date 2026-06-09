import { useState } from 'react';
import styled from '@emotion/styled';
import { useNavigate, useParams } from 'react-router-dom';
import { useRoom } from '@/hooks/useRooms';
import { useCreateReview } from '@/hooks/useReviews';
import { useToast } from '@/components/common/Toast';
import { StarRating } from '@/components/review/StarRating';
import { Button } from '@/components/common/Button';
import { ROUTES } from '@/constants';
import { media } from '@/styles/theme';
import type { ApiError } from '@/types';

const Page = styled.div`
  max-width: 1080px;
  margin: 0 auto;
  padding: 56px 32px 80px;
  ${media.mobile} {
    padding: 32px 16px 64px;
  }
`;

const Title = styled.h1`
  font-size: ${({ theme }) => theme.font.size['2xl']};
  font-weight: ${({ theme }) => theme.font.weight.extrabold};
`;

const Desc = styled.p`
  margin-top: 6px;
  font-size: ${({ theme }) => theme.font.size.sm};
  color: ${({ theme }) => theme.color.textMuted};
`;

const StarsRow = styled.div`
  margin: 28px 0 20px;
`;

const Textarea = styled.textarea<{ $invalid: boolean }>`
  width: 100%;
  min-height: 280px;
  padding: 20px 22px;
  background: ${({ theme }) => theme.color.surfaceAlt};
  border: 1.5px solid ${({ theme, $invalid }) => ($invalid ? theme.color.danger : 'transparent')};
  border-radius: ${({ theme }) => theme.radius.lg};
  font-size: ${({ theme }) => theme.font.size.base};
  line-height: 1.6;
  resize: vertical;
  transition: border-color 0.15s ease;
  &:focus {
    outline: none;
    border-color: ${({ theme, $invalid }) => ($invalid ? theme.color.danger : theme.color.primary)};
  }
`;

const Counter = styled.div`
  margin-top: 8px;
  text-align: right;
  font-size: ${({ theme }) => theme.font.size.xs};
  color: ${({ theme }) => theme.color.textMuted};
`;

const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 24px;
`;

const MAX = 1000;

export default function ReviewWrite() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const roomQuery = useRoom(roomId);
  const createReview = useCreateReview(roomId ?? '');

  const [rating, setRating] = useState(0);
  const [content, setContent] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const contentInvalid = submitted && content.trim().length === 0;
  const ratingInvalid = submitted && rating === 0;

  function handleSubmit() {
    setSubmitted(true);
    if (rating === 0) {
      toast.error('별점을 선택해 주세요.');
      return;
    }
    if (content.trim().length === 0) return;

    createReview.mutate(
      { rating, content: content.trim() },
      {
        onSuccess: () => {
          toast.success('리뷰가 등록되었습니다.');
          navigate(ROUTES.room(roomId!));
        },
        onError: (err) => toast.error((err as unknown as ApiError).message),
      },
    );
  }

  const roomLabel = roomQuery.data?.roomNumber ?? '';

  return (
    <Page>
      <Title>{roomLabel} 리뷰 작성하기</Title>
      <Desc>모두가 편하게 이용할 수 있도록 악의적인 표현이나 허위 내용은 삼가 주세요.</Desc>

      <StarsRow>
        <StarRating value={rating} editable size={34} onChange={setRating} />
        {ratingInvalid && (
          <span style={{ marginLeft: 12, color: '#FF4848', fontSize: 13 }}>별점을 선택해 주세요.</span>
        )}
      </StarsRow>

      <Textarea
        $invalid={contentInvalid}
        placeholder="내용을 입력하세요"
        value={content}
        maxLength={MAX}
        onChange={(e) => setContent(e.target.value)}
      />
      <Counter>
        {content.length} / {MAX}
      </Counter>

      <Actions>
        <Button variant="secondary" onClick={() => navigate(-1)}>
          취소
        </Button>
        <Button onClick={handleSubmit} loading={createReview.isPending} disabled={createReview.isPending}>
          작성완료
        </Button>
      </Actions>
    </Page>
  );
}
