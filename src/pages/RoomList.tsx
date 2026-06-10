import { useEffect, useMemo, useState } from 'react';
import styled from '@emotion/styled';
import type { Gender } from '@/types';
import { useRooms } from '@/hooks/useRooms';
import { useDebounce } from '@/hooks/useDebounce';
import { useRecentSearch } from '@/hooks/useRecentSearch';
import { FilterSidebar } from '@/components/room/FilterSidebar';
import { SearchBar } from '@/components/room/SearchBar';
import { RecentSearchChips } from '@/components/room/RecentSearchChips';
import { RoomCard } from '@/components/room/RoomCard';
import { EmptyState, ErrorState } from '@/components/common/StateView';
import { Button } from '@/components/common/Button';
import { media } from '@/styles/theme';

const Layout = styled.div`
  display: flex;
  max-width: ${({ theme }) => theme.layout.maxWidth};
  margin: 0 auto;
  padding: 32px;
  gap: 32px;

  ${media.tablet} {
    flex-direction: column;
    padding: 20px 16px;
    gap: 20px;
  }
`;

const Content = styled.div`
  flex: 1;
  min-width: 0;
`;

const SearchArea = styled.div`
  max-width: 640px;
  margin: 0 auto 28px;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 24px 20px;

  ${media.desktop} {
    grid-template-columns: repeat(3, 1fr);
  }
  ${media.tablet} {
    grid-template-columns: repeat(2, 1fr);
  }
  ${media.mobile} {
    grid-template-columns: 1fr;
  }
`;

const Pager = styled.div`
  display: flex;
  justify-content: center;
  gap: 10px;
  margin-top: 28px;
`;

const SkeletonCard = styled.div`
  aspect-ratio: 4 / 3;
  border-radius: ${({ theme }) => theme.radius.lg};
  background: linear-gradient(90deg, #efede7 25%, #f6f5f1 37%, #efede7 63%);
  background-size: 400% 100%;
  animation: shimmer 1.4s ease infinite;
  @keyframes shimmer {
    0% {
      background-position: 100% 0;
    }
    100% {
      background-position: -100% 0;
    }
  }
`;

export default function RoomList() {
  const [gender, setGender] = useState<Gender>('male');
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [page, setPage] = useState(1);
  const debouncedQuery = useDebounce(query, 350);
  const recent = useRecentSearch();

  const { data, isLoading, isError, refetch } = useRooms({
    gender,
    q: debouncedQuery || undefined,
    page,
  });

  useEffect(() => {
    setPage(1);
  }, [gender, debouncedQuery]);

  const showRecent = focused && query.length === 0 && recent.items.length > 0;
  const rooms = data?.items ?? [];

  const skeletons = useMemo(() => Array.from({ length: 8 }, (_, i) => i), []);

  function commitSearch(term: string) {
    setQuery(term);
    recent.add(term);
    setFocused(false);
    setPage(1);
  }

  return (
    <Layout>
      <FilterSidebar value={gender} onChange={setGender} />
      <Content>
        <SearchArea>
          <SearchBar
            value={query}
            onChange={setQuery}
            onSubmit={commitSearch}
            onFocus={() => setFocused(true)}
          />
          {showRecent && (
            <RecentSearchChips
              items={recent.items}
              onSelect={commitSearch}
              onRemove={recent.remove}
              onClear={recent.clear}
            />
          )}
        </SearchArea>

        {isLoading ? (
          <Grid>
            {skeletons.map((i) => (
              <SkeletonCard key={i} />
            ))}
          </Grid>
        ) : isError ? (
          <ErrorState onRetry={() => refetch()} />
        ) : rooms.length === 0 ? (
          <EmptyState title="검색 결과가 없어요" description="다른 검색어나 필터를 사용해 보세요." />
        ) : (
          <Grid>
            {rooms.map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </Grid>
        )}

        {!isLoading && !isError && data && data.total > 0 && (
          <Pager>
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              이전
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={!data.hasNext}
              onClick={() => setPage((p) => (data.hasNext ? p + 1 : p))}
            >
              다음
            </Button>
          </Pager>
        )}
      </Content>
    </Layout>
  );
}
