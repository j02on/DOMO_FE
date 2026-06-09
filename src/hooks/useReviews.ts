import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { reviewApi } from '@/api/reviewApi';
import type { CreateReviewInput, Paginated, Review, ReviewSort } from '@/types';

export const reviewKeys = {
  list: (roomId: string, sort: ReviewSort) => ['reviews', roomId, sort] as const,
  room: (roomId: string) => ['reviews', roomId] as const,
};

export function useReviews(roomId: string | undefined, sort: ReviewSort) {
  return useQuery({
    queryKey: reviewKeys.list(roomId ?? '', sort),
    queryFn: () => reviewApi.getReviews(roomId as string, sort),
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
      const prev = qc.getQueryData<Paginated<Review>>(key);
      qc.setQueryData<Paginated<Review>>(key, (old) =>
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
      if (ctx?.prev) qc.setQueryData(key, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: reviewKeys.room(roomId) }),
  });
}

export function useCreateReview(roomId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateReviewInput) => reviewApi.createReview(roomId, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: reviewKeys.room(roomId) });
      qc.invalidateQueries({ queryKey: ['rooms', 'detail', roomId] });
    },
  });
}
