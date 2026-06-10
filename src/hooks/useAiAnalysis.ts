import { useCallback, useEffect, useRef, useState } from 'react';
import type { Review, RoomAnalysis } from '@/types';
import { streamRoomAnalysis, toRoomAnalysis, type AnalysisUpdate } from '@/api/ai/aiApi';
import type { AiStreamError } from '@/api/ai/aiClient';

type Status = 'idle' | 'streaming' | 'done' | 'error';

interface UseAiAnalysisResult {
  analysis: RoomAnalysis | null;
  status: Status;
  error: string | null;
  retry: () => void;
}

/**
 * 방 리뷰를 Claude 프록시로 보내 분석 결과를 스트리밍으로 수신.
 * - 마운트 시 자동 시작, 언마운트/방 변경 시 AbortController 로 취소
 * - 실패 시 error 노출 + retry 제공
 */
export function useAiAnalysis(
  roomId: string | undefined,
  reviews: Review[] | undefined,
  enabled: boolean,
): UseAiAnalysisResult {
  const [analysis, setAnalysis] = useState<RoomAnalysis | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  // 최신 reviews 를 ref 로 보관 → 정렬 변경(배열 identity 변화)으로 재실행되지 않게.
  const reviewsRef = useRef<Review[] | undefined>(reviews);
  reviewsRef.current = reviews;

  const start = useCallback(() => {
    const current = reviewsRef.current;
    if (!roomId || !current || current.length === 0) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStatus('streaming');
    setError(null);
    setAnalysis(null);

    const slimReviews = current.map((r) => ({ rating: r.rating, content: r.content }));
    const apply = (update: AnalysisUpdate) => setAnalysis(toRoomAnalysis(roomId, update, current));

    streamRoomAnalysis(roomId, slimReviews, {
      signal: controller.signal,
      onUpdate: apply,
      onDone: (final) => {
        apply(final);
        setStatus('done');
      },
      onError: (err: AiStreamError) => {
        setError(
          err.status === 429
            ? 'AI 사용량이 많아 잠시 후 다시 시도해 주세요.'
            : err.message || 'AI 분석에 실패했습니다.',
        );
        setStatus('error');
      },
    });
  }, [roomId]);

  // 분석은 방(roomId)과 리뷰 개수에만 의존 — 정렬만 바뀌면 재호출하지 않음(비용 절감).
  const signature = enabled && roomId ? `${roomId}:${reviews?.length ?? 0}` : '';
  useEffect(() => {
    if (!signature) return;
    const delayMs = import.meta.env.DEV ? 400 : 0;
    const timer = window.setTimeout(() => {
      start();
    }, delayMs);
    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [signature, start]);

  return { analysis, status, error, retry: start };
}
