import { useMemo, useState } from 'react';
import styled from '@emotion/styled';
import { useNavigate, useParams } from 'react-router-dom';
import type { ReviewSort } from '@/types';
import { useRoom, useCompareRooms } from '@/hooks/useRooms';
import { useReviews, useToggleHelpful } from '@/hooks/useReviews';
import { useAiAnalysis } from '@/hooks/useAiAnalysis';
import { useAuth } from '@/store/AuthContext';
import { useToast } from '@/components/common/Toast';
import { Tag, TagList } from '@/components/common/Tag';
import { Button } from '@/components/common/Button';
import { CenteredSpinner } from '@/components/common/Spinner';
import { ErrorState, EmptyState } from '@/components/common/StateView';
import { SentimentBarChart } from '@/components/ai/SentimentBarChart';
import { RatingHistogram } from '@/components/ai/RatingHistogram';
import { ProsConsSummary } from '@/components/ai/ProsConsSummary';
import { KeywordExtractList } from '@/components/ai/KeywordExtract';
import { RoomCompareCard } from '@/components/room/RoomCompareCard';
import { SortTabs } from '@/components/review/SortTabs';
import { ReviewItem } from '@/components/review/ReviewItem';
import { ROUTES } from '@/constants';
import { media } from '@/styles/theme';

const Page = styled.div`
  max-width: 1080px;
  margin: 0 auto;
  padding: 40px 32px 80px;
  ${media.mobile} {
    padding: 24px 16px 64px;
  }
`;

const TopGrid = styled.section`
  display: grid;
  grid-template-columns: 1fr 320px;
  gap: 32px;
  align-items: start;
  ${media.tablet} {
    grid-template-columns: 1fr;
  }
`;

const Title = styled.h1`
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  font-size: ${({ theme }) => theme.font.size['2xl']};
  font-weight: ${({ theme }) => theme.font.weight.extrabold};
`;

const Capacity = styled.p`
  margin-top: 6px;
  color: ${({ theme }) => theme.color.textMuted};
  font-size: ${({ theme }) => theme.font.size.base};
`;

const Charts = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 32px;
  margin-top: 28px;
`;

const HeroImage = styled.div`
  aspect-ratio: 4 / 3;
  border-radius: ${({ theme }) => theme.radius.lg};
  background: ${({ theme }) => theme.color.cardImg};
  overflow: hidden;
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const SectionTitle = styled.h2`
  font-size: ${({ theme }) => theme.font.size.xl};
  font-weight: ${({ theme }) => theme.font.weight.bold};
  margin: 48px 0 16px;
`;

const CompareGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  ${media.desktop} {
    grid-template-columns: repeat(2, 1fr);
  }
  ${media.mobile} {
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
`;

const ReviewHead = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  margin: 48px 0 8px;
  flex-wrap: wrap;
`;

const ReviewTitle = styled.h2`
  font-size: ${({ theme }) => theme.font.size.xl};
  font-weight: ${({ theme }) => theme.font.weight.bold};
  span {
    color: ${({ theme }) => theme.color.textMuted};
    margin-left: 8px;
  }
`;

const WriteBtnWrap = styled.div`
  margin-left: auto;
`;

const ReviewUl = styled.ul`
  margin-top: 8px;
`;

const AiErrorBox = styled.div`
  margin-top: 28px;
`;

export default function RoomDetail() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const [sort, setSort] = useState<ReviewSort>('recent');

  const roomQuery = useRoom(roomId);
  const compareQuery = useCompareRooms(roomId);
  const reviewsQuery = useReviews(roomId, sort);
  const toggleHelpful = useToggleHelpful(roomId ?? '', sort);

  const reviews = reviewsQuery.data?.items;
  const ai = useAiAnalysis(roomId, reviews, !!reviews && reviews.length > 0);

  const reviewCount = reviewsQuery.data?.total ?? roomQuery.data?.reviewCount ?? 0;
  const distribution = useMemo(
    () => ai.analysis?.ratingDistribution ?? [],
    [ai.analysis],
  );

  function handleWrite() {
    if (!roomId) return;
    if (!isAuthenticated) {
      toast.error('리뷰 작성은 로그인 후 이용할 수 있어요.');
      navigate(ROUTES.login);
      return;
    }
    navigate(ROUTES.reviewWrite(roomId));
  }

  if (roomQuery.isLoading) return <CenteredSpinner label="방 정보를 불러오는 중..." />;
  if (roomQuery.isError || !roomQuery.data)
    return <ErrorState title="방 정보를 불러오지 못했어요" onRetry={() => roomQuery.refetch()} />;

  const room = roomQuery.data;
  const aiLoading = ai.status === 'streaming' || (ai.status === 'idle' && !!reviews?.length);

  return (
    <Page>
      <TopGrid>
        <div>
          <Title>
            {room.name}
            <TagList>
              {room.tags.map((t) => (
                <Tag key={t.label} {...t} />
              ))}
            </TagList>
          </Title>
          <Capacity>{room.capacity}인실</Capacity>

          <Charts>
            {ai.analysis ? (
              <>
                <SentimentBarChart
                  positiveRate={ai.analysis.positiveRate}
                  negativeRate={ai.analysis.negativeRate}
                  total={ai.analysis.totalReviews}
                />
                <RatingHistogram rating={room.rating} distribution={distribution} total={ai.analysis.totalReviews} />
              </>
            ) : (
              <CenteredSpinner label="AI가 리뷰를 분석하고 있어요" />
            )}
          </Charts>
        </div>

        <HeroImage>{room.imageUrl && <img src={room.imageUrl} alt={room.name} />}</HeroImage>
      </TopGrid>

      {ai.status === 'error' ? (
        <AiErrorBox>
          <ErrorState title="AI 분석에 실패했어요" description={ai.error ?? undefined} onRetry={ai.retry} />
        </AiErrorBox>
      ) : (
        <>
          <ProsConsSummary
            pros={ai.analysis?.pros ?? []}
            cons={ai.analysis?.cons ?? []}
            loading={aiLoading}
          />
          {ai.analysis && ai.analysis.keywords.length > 0 && (
            <KeywordExtractList keywords={ai.analysis.keywords} />
          )}
        </>
      )}

      {/* 호실 비교 */}
      <SectionTitle>호실 비교</SectionTitle>
      {compareQuery.data && compareQuery.data.length > 0 ? (
        <CompareGrid>
          {compareQuery.data.map((r) => (
            <RoomCompareCard key={r.id} room={r} />
          ))}
        </CompareGrid>
      ) : (
        <EmptyState title="비교할 호실이 없어요" />
      )}

      {/* 리뷰 */}
      <ReviewHead>
        <ReviewTitle>
          리뷰<span>{reviewCount}개</span>
        </ReviewTitle>
        <SortTabs value={sort} onChange={setSort} />
        <WriteBtnWrap>
          <Button onClick={handleWrite}>리뷰 작성</Button>
        </WriteBtnWrap>
      </ReviewHead>

      {reviewsQuery.isLoading ? (
        <CenteredSpinner />
      ) : reviewsQuery.isError ? (
        <ErrorState onRetry={() => reviewsQuery.refetch()} />
      ) : reviews && reviews.length > 0 ? (
        <ReviewUl>
          {reviews.map((review) => (
            <ReviewItem
              key={review.id}
              review={review}
              pending={toggleHelpful.isPending}
              onHelpful={(id) => {
                if (!isAuthenticated) {
                  toast.error('로그인 후 이용할 수 있어요.');
                  return;
                }
                toggleHelpful.mutate(id);
              }}
            />
          ))}
        </ReviewUl>
      ) : (
        <EmptyState title="아직 리뷰가 없어요" description="첫 번째 리뷰를 남겨보세요!" />
      )}
    </Page>
  );
}
