import { useEffect, useMemo, useState } from 'react';
import styled from '@emotion/styled';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import type { ReviewSort } from '@/types';
import { useRoom, useCompareRooms } from '@/hooks/useRooms';
import { useReviews, useToggleHelpful } from '@/hooks/useReviews';
import { useAiAnalysis } from '@/hooks/useAiAnalysis';
import { useDebounce } from '@/hooks/useDebounce';
import { useAuth } from '@/store/AuthContext';
import { useToast } from '@/components/common/Toast';
import { Tag, TagList } from '@/components/common/Tag';
import { Button } from '@/components/common/Button';
import { CenteredSpinner } from '@/components/common/Spinner';
import { ErrorState, EmptyState } from '@/components/common/StateView';
import { SearchBar } from '@/components/room/SearchBar';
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
  position: relative;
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

const GalleryButton = styled.button`
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 36px;
  height: 36px;
  border-radius: 999px;
  border: none;
  background: rgba(255, 255, 255, 0.9);
  box-shadow: ${({ theme }) => theme.shadow.sm};
  color: ${({ theme }) => theme.color.text};
`;

const PrevButton = styled(GalleryButton)`
  left: 12px;
`;

const NextButton = styled(GalleryButton)`
  right: 12px;
`;

const Dots = styled.div`
  position: absolute;
  left: 50%;
  bottom: 14px;
  transform: translateX(-50%);
  display: flex;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(26, 26, 26, 0.36);
`;

const Dot = styled.button<{ $active: boolean }>`
  width: 8px;
  height: 8px;
  border-radius: 999px;
  border: none;
  background: ${({ $active }) => ($active ? '#fff' : 'rgba(255, 255, 255, 0.45)')};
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

const ReviewFilter = styled.div`
  max-width: 520px;
  margin: 16px 0 0;
`;

const AiErrorBox = styled.div`
  margin-top: 28px;
`;

export default function RoomDetail() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const [sort, setSort] = useState<ReviewSort>('recent');
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [reviewKeyword, setReviewKeyword] = useState('');
  const debouncedReviewKeyword = useDebounce(reviewKeyword, 250);

  const roomQuery = useRoom(roomId);
  const compareQuery = useCompareRooms(roomId);
  const reviewsQuery = useReviews(roomId, sort);
  const visibleReviewsQuery = useReviews(roomId, sort, debouncedReviewKeyword || undefined);
  const toggleHelpful = useToggleHelpful(roomId ?? '', sort);

  const reviews = reviewsQuery.data?.items;
  const visibleReviews = visibleReviewsQuery.data?.items;
  const ai = useAiAnalysis(roomId, reviews, !!reviews && reviews.length > 0);

  const reviewCount = reviewsQuery.data?.total ?? roomQuery.data?.reviewCount ?? 0;
  const distribution = useMemo(
    () => ai.analysis?.ratingDistribution ?? [],
    [ai.analysis],
  );
  const aiKeywords = ai.analysis?.keywords?.slice(0, 5).map((item) => item.keyword) ?? [];
  const titleKeywords = (aiKeywords.length > 0 ? aiKeywords : roomQuery.data?.previewKeywords ?? []).slice(0, 5);
  const images = roomQuery.data?.imageUrls ?? [];

  useEffect(() => {
    if (ai.status !== 'done' || !roomId) return;
    void queryClient.invalidateQueries({ queryKey: ['rooms'] });
    void queryClient.invalidateQueries({ queryKey: ['rooms', 'detail', roomId] });
    void queryClient.invalidateQueries({ queryKey: ['rooms', 'compare', roomId] });
  }, [ai.status, queryClient, roomId]);

  useEffect(() => {
    setGalleryIndex(0);
  }, [roomId]);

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
  const currentImage = images[galleryIndex] ?? room.imageUrl;
  const hasMultipleImages = images.length > 1;
  const activeReviewsQuery = debouncedReviewKeyword.trim().length > 0 ? visibleReviewsQuery : reviewsQuery;

  return (
    <Page>
      <TopGrid>
        <div>
          <Title>
            {room.name}
            {titleKeywords.length > 0 && (
              <TagList>
                {titleKeywords.map((keyword) => (
                  <Tag key={keyword} label={keyword} tone="light" />
                ))}
              </TagList>
            )}
            <TagList>
              {room.tags.map((t) => (
                <Tag key={t.label} {...t} />
              ))}
            </TagList>
          </Title>
          <Capacity>{room.capacity}인실</Capacity>

          <Charts>
            {reviewCount === 0 ? (
              <EmptyState
                title="아직 데이터가 없다"
                description="리뷰가 쌓이면 긍정/부정 비율, 장단점 요약, 키워드 분석이 표시돼요."
              />
            ) : ai.analysis ? (
              <>
                <SentimentBarChart
                  positiveRate={ai.analysis.positiveRate}
                  neutralRate={ai.analysis.neutralRate}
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

        <HeroImage>
          {currentImage && <img src={currentImage} alt={room.name} />}
          {hasMultipleImages && (
            <>
              <PrevButton
                type="button"
                onClick={() => setGalleryIndex((index) => (index - 1 + images.length) % images.length)}
                aria-label="이전 이미지"
              >
                ←
              </PrevButton>
              <NextButton
                type="button"
                onClick={() => setGalleryIndex((index) => (index + 1) % images.length)}
                aria-label="다음 이미지"
              >
                →
              </NextButton>
              <Dots>
                {images.map((_, index) => (
                  <Dot
                    key={index}
                    type="button"
                    $active={index === galleryIndex}
                    aria-label={`${index + 1}번 이미지`}
                    onClick={() => setGalleryIndex(index)}
                  />
                ))}
              </Dots>
            </>
          )}
        </HeroImage>
      </TopGrid>

      {reviewCount === 0 ? null : ai.status === 'error' ? (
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
      <ReviewFilter>
        <SearchBar
          value={reviewKeyword}
          onChange={setReviewKeyword}
          onSubmit={setReviewKeyword}
          placeholder="벌레, 온수, 청결 등 리뷰 키워드 검색"
        />
      </ReviewFilter>

      {activeReviewsQuery.isLoading ? (
        <CenteredSpinner />
      ) : activeReviewsQuery.isError ? (
        <ErrorState onRetry={() => activeReviewsQuery.refetch()} />
      ) : visibleReviews && visibleReviews.length > 0 ? (
        <ReviewUl>
          {visibleReviews.map((review) => (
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
      ) : reviewKeyword.trim().length > 0 ? (
        <EmptyState title="검색된 리뷰가 없어요" description="다른 키워드로 다시 찾아보세요." />
      ) : (
        <EmptyState title="아직 리뷰가 없어요" description="첫 번째 리뷰를 남겨보세요!" />
      )}
    </Page>
  );
}
