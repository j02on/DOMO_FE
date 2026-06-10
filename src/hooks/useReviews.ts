import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { reviewApi } from '@/api/reviewApi';
import type { CreateReviewInput, Paginated, Review, ReviewSort } from '@/types';

export const reviewKeys = {
  list: (roomId: string, sort: ReviewSort, keyword?: string) => ['reviews', roomId, sort, keyword ?? ''] as const,
  room: (roomId: string) => ['reviews', roomId] as const,
};

export function useReviews(roomId: string | undefined, sort: ReviewSort, keyword?: string) {
  return useQuery({
    queryKey: reviewKeys.list(roomId ?? '', sort, keyword),
    queryFn: () => reviewApi.getReviews(roomId as string, sort, keyword),
    enabled: !!roomId,
  });
}

/** 도움돼요 토글 — 낙관적 업데이트 후 실패 시 롤백 */
export function useToggleHelpful(roomId: string, sort: ReviewSort) {
  const qc = useQueryClient();
  const key = reviewKeys.list(roomId, sort);

  return useMutation({
    mutationFn: (reviewId: string) => reviewApi.toggleHelpful(reviewId),
    onMutate: async (reviewId) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueriesData<Paginated<Review>>({ queryKey: key });
      qc.setQueriesData<Paginated<Review>>({ queryKey: key }, (old) =>
        old
          ? {
              ...old,
              items: old.items.map((r) =>
                r.id === reviewId
                  ? {
                      ...r,
                      helpedByMe: !r.helpedByMe,
                      helpfulCount: r.helpfulCount + (r.helpedByMe ? -1 : 1),
                    }
                  : r,
              ),
            }
          : old,
      );
      return { prev };
    },
    onError: (_err, _id, ctx) => {
      ctx?.prev.forEach(([queryKey, data]) => qc.setQueryData(queryKey, data));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: reviewKeys.room(roomId) }),
  });
}

export function useCreateReview(roomId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateReviewInput) => reviewApi.createReview(roomId, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['rooms'] });
      qc.invalidateQueries({ queryKey: reviewKeys.room(roomId) });
      qc.invalidateQueries({ queryKey: ['rooms', 'detail', roomId] });
    },
  });
}
