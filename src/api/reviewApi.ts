import { apiClient } from './client';
import type { CreateReviewInput, Paginated, Review, ReviewSort } from '@/types';

export const reviewApi = {
  getReviews: (roomId: string, sort: ReviewSort = 'recent', keyword?: string) =>
    apiClient
      .get<Paginated<Review>>(`/api/rooms/${roomId}/reviews`, { params: { sort, keyword } })
      .then((r) => r.data),

  createReview: (roomId: string, input: CreateReviewInput) =>
    apiClient.post<Review>(`/api/rooms/${roomId}/reviews`, input).then((r) => r.data),

  toggleHelpful: (reviewId: string) =>
    apiClient
      .post<{ helpfulCount: number; helpedByMe: boolean }>(`/api/reviews/${reviewId}/helpful`)
      .then((r) => r.data),
};
