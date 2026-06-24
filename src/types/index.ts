// ──────────────────────────────────────────────────────────────
// DOMO 도메인 타입 — API 계약(mock/실서버 공통)의 단일 소스.
// ──────────────────────────────────────────────────────────────

export type Gender = 'male' | 'female';

/** 방 카드/리스트에 쓰이는 요약 정보 */
export interface RoomSummary {
  id: string;
  name: string; // "기숙사 107호"
  roomNumber: string; // "107호"
  gender: Gender;
  capacity: number; // 인실 (2 → 2인실)
  thumbnailUrl: string | null;
  tags: RoomTag[];
  rating: number; // 평균 별점 (0~5)
  positiveRate: number; // 긍정 비율 (0~100)
  previewKeywords: string[];
}

export interface RoomTag {
  label: string; // "시설 깔끔"
  tone: 'filled' | 'light';
}

/** 방 상세 정보 */
export interface RoomDetail extends RoomSummary {
  imageUrl: string | null;
  imageUrls: string[];
  reviewCount: number;
}

export type ReviewSort = 'recent' | 'oldest' | 'popular';

export interface Review {
  id: string;
  roomId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  rating: number; // 1~5
  content: string;
  helpfulCount: number;
  helpedByMe: boolean;
  createdAt: string; // ISO
}

export interface CreateReviewInput {
  rating: number;
  content: string;
}

// ── 인증 ──────────────────────────────────────────────
export interface User {
  id: string;
  email: string;
  name: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

// ── AI 분석 결과 ──────────────────────────────────────
export interface RatingDistribution {
  score: 1 | 2 | 3 | 4 | 5;
  percentage: number; // 0~100
}

export interface KeywordExtract {
  keyword: string; // "청결"
  quote: string; // "방이 깔끔함"
}

/** OpenAI 가 구조화 출력으로 반환하는 방 분석 결과 */
export interface RoomAnalysis {
  roomId: string;
  totalReviews: number;
  positiveRate: number; // 긍정 %
  neutralRate: number; // 중립 %
  negativeRate: number; // 부정 %
  ratingDistribution: RatingDistribution[];
  pros: string[]; // 3줄 장점 요약
  cons: string[]; // 3줄 단점 요약
  keywords: KeywordExtract[];
}

// ── 공통 ──────────────────────────────────────────────
export interface Paginated<T> {
  items: T[];
  page: number;
  hasNext: boolean;
  total: number;
}

/** 정규화된 API 에러 */
export interface ApiError {
  status: number;
  code: string;
  message: string;
}
