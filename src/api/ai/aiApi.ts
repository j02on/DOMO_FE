import type { RatingDistribution, Review, RoomAnalysis } from '@/types';
import { streamPost, type AiStreamError } from './aiClient';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export interface AnalysisUpdate {
  positiveRate?: number;
  neutralRate?: number;
  negativeRate?: number;
  ratingDistribution?: RatingDistribution[];
  pros: string[];
  cons: string[];
  keywords: { keyword: string; quote: string }[];
}

export interface StreamAnalysisHandlers {
  onUpdate: (partial: AnalysisUpdate) => void;
  onDone?: (final: AnalysisUpdate) => void;
  onError?: (error: AiStreamError) => void;
  signal?: AbortSignal;
}

/**
 * 서버는 OpenAI 응답을 다음 라인 프로토콜의 텍스트로 흘려보냅니다.
 *   POSITIVE: 90
 *   DISTRIBUTION: 30,10,20,40,10
 *   PROS: 창가 쪽 햇빛이 잘 들어와요.
 *   CONS: 밤에 소음이 있어요.
 *   KEYWORD: 청결 | 방이 깔끔함
 * 토큰을 누적해 완성된 라인 단위로 파싱하여 점진적으로 UI 를 채웁니다.
 */
export function streamRoomAnalysis(
  roomId: string,
  reviews: Pick<Review, 'rating' | 'content'>[],
  handlers: StreamAnalysisHandlers,
) {
  const state: AnalysisUpdate = { pros: [], cons: [], keywords: [] };
  let buffer = '';

  const parseLine = (raw: string) => {
    const line = raw.trim();
    if (!line) return;
    const [tag, ...rest] = line.split(':');
    const value = rest.join(':').trim();
    switch (tag.trim().toUpperCase()) {
      case 'POSITIVE': {
        const p = Number(value);
        if (!Number.isNaN(p)) {
          state.positiveRate = p;
        }
        break;
      }
      case 'NEGATIVE': {
        const n = Number(value);
        if (!Number.isNaN(n)) {
          state.negativeRate = n;
        }
        break;
      }
      case 'NEUTRAL': {
        const n = Number(value);
        if (!Number.isNaN(n)) {
          state.neutralRate = n;
        }
        break;
      }
      case 'DISTRIBUTION': {
        const nums = value.split(',').map((n) => Number(n.trim()));
        if (nums.length === 5 && nums.every((n) => !Number.isNaN(n))) {
          state.ratingDistribution = nums.map((percentage, i) => ({
            score: (i + 1) as RatingDistribution['score'],
            percentage,
          }));
        }
        break;
      }
      case 'PROS':
        if (value) state.pros.push(value);
        break;
      case 'CONS':
        if (value) state.cons.push(value);
        break;
      case 'KEYWORD': {
        const [keyword, quote] = value.split('|').map((s) => s.trim());
        if (keyword && quote) state.keywords.push({ keyword, quote });
        break;
      }
    }
  };

  return streamPost(
    `${API_BASE}/api/ai/rooms/${roomId}/analyze/stream`,
    { reviews },
    {
      signal: handlers.signal,
      onToken: (text) => {
        buffer += text;
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? ''; // 마지막 미완성 라인은 보류
        for (const l of lines) parseLine(l);
        handlers.onUpdate({ ...state, pros: [...state.pros], cons: [...state.cons], keywords: [...state.keywords] });
      },
      onDone: () => {
        if (buffer.trim()) parseLine(buffer);
        const final = { ...state, pros: [...state.pros], cons: [...state.cons], keywords: [...state.keywords] };
        handlers.onUpdate(final);
        handlers.onDone?.(final);
      },
      onError: (err) => handlers.onError?.(err as AiStreamError),
    },
  );
}

function normalizeSentimentRates(
  update: AnalysisUpdate,
  reviews: Pick<Review, 'rating' | 'content'>[],
) {
  const total = reviews.length;
  if (total === 0) {
    return { positiveRate: 0, neutralRate: 0, negativeRate: 0 };
  }

  const positiveHints = ['좋', '만족', '괜찮', '편하', '넓', '조용', '깔끔', '쾌적', '안정', '무난', '편리', '밝', '깨끗', '적응', '수월'];
  const negativeHints = ['아쉽', '불편', '별로', '더럽', '지저분', '냄새', '벌레', '시끄', '좁', '답답', '힘들', '버겁', '대기', '고장', '문제'];
  const localPositive = Math.round(
    (reviews.filter((review) => positiveHints.some((hint) => review.content.includes(hint))).length / total) * 100,
  );
  const localNegative = Math.round(
    (reviews.filter((review) => negativeHints.some((hint) => review.content.includes(hint))).length / total) * 100,
  );
  const localNeutral = Math.max(0, 100 - localPositive - localNegative);

  let positiveRate = update.positiveRate ?? localPositive;
  let neutralRate = update.neutralRate ?? localNeutral;
  let negativeRate = update.negativeRate ?? localNegative;

  const sum = positiveRate + neutralRate + negativeRate;
  if (sum !== 100 && sum > 0) {
    const scale = 100 / sum;
    positiveRate = Math.round(positiveRate * scale);
    neutralRate = Math.round(neutralRate * scale);
    negativeRate = Math.max(0, 100 - positiveRate - neutralRate);
  }

  return { positiveRate, neutralRate, negativeRate };
}

/** 스트림 결과 → 정식 RoomAnalysis 로 정규화 (분포 누락 시 리뷰에서 계산) */
export function toRoomAnalysis(
  roomId: string,
  update: AnalysisUpdate,
  reviews: Pick<Review, 'rating' | 'content'>[],
): RoomAnalysis {
  const { positiveRate, neutralRate, negativeRate } = normalizeSentimentRates(update, reviews);
  return {
    roomId,
    totalReviews: reviews.length,
    positiveRate,
    neutralRate,
    negativeRate,
    ratingDistribution:
      update.ratingDistribution ??
      [1, 2, 3, 4, 5].map((score) => ({
        score: score as RatingDistribution['score'],
        percentage: 0,
      })),
    pros: update.pros,
    cons: update.cons,
    keywords: update.keywords,
  };
}
