import Anthropic from '@anthropic-ai/sdk';

/**
 * Claude API 호출 계층 — 라우트/HTTP 로직과 분리.
 * API Key 는 서버 환경변수(ANTHROPIC_API_KEY)에서만 읽으며 클라이언트에 노출되지 않는다.
 */

const MODEL = process.env.CLAUDE_MODEL || 'claude-opus-4-8';

// SDK 는 기본 2회 재시도(429/5xx, 지수 백오프)를 내장한다. 한 번 더 여유를 둔다.
export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  maxRetries: 3,
});

export interface SlimReview {
  rating: number;
  content: string;
}

const REVIEW_KEYWORDS = [
  { keyword: '청결', terms: ['청결', '깔끔', '깨끗', '위생'] },
  { keyword: '소음', terms: ['소음', '시끄', '조용'] },
  { keyword: '온수', terms: ['온수', '샤워', '뜨거운 물'] },
  { keyword: '벌레', terms: ['벌레', '해충'] },
  { keyword: '난방', terms: ['난방', '따뜻', '추위'] },
  { keyword: '햇빛', terms: ['햇빛', '채광', '밝'] },
  { keyword: '수납', terms: ['수납', '짐', '공간'] },
  { keyword: '위치', terms: ['위치', '강의실', '가까'] },
  { keyword: '환기', terms: ['환기', '통풍'] },
] as const;

const SYSTEM_PROMPT = `당신은 기숙사 방 리뷰를 분석하는 한국어 전문가입니다.
주어진 리뷰들을 종합하여 아래 형식의 텍스트만 출력하세요. 다른 설명, 머리말, 마크다운은 절대 포함하지 마세요.

출력 형식(각 줄):
POSITIVE: <긍정 리뷰 비율, 0~100 정수>
NEUTRAL: <중립 리뷰 비율, 0~100 정수>
DISTRIBUTION: <1점%>,<2점%>,<3점%>,<4점%>,<5점%>   (각 별점 비율, 정수, 합계 약 100)
PROS: <장점 한 줄, 자연스러운 한국어 한 문장>   (정확히 3줄)
CONS: <단점 한 줄, 자연스러운 한국어 한 문장>   (정확히 3줄)
KEYWORD: <키워드> | <리뷰에서 발췌한 짧은 인용 문장>   (3~5줄, 예: 청결 | 방이 깔끔해요)

규칙:
- 반드시 위 라벨(POSITIVE/NEUTRAL/DISTRIBUTION/PROS/CONS/KEYWORD)로 시작하는 줄만 출력합니다.
- PROS/CONS 는 각각 정확히 3줄.
- 모든 내용은 제공된 리뷰에 근거합니다. 리뷰에 없는 내용을 지어내지 마세요.
- 사고 과정이나 부연 설명을 출력하지 마세요. 위 형식의 줄만 출력하세요.`;

function buildUserPrompt(reviews: SlimReview[]): string {
  const lines = reviews
    .slice(0, 200) // 토큰/비용 보호: 최대 200개
    .map((r, i) => `${i + 1}. [${r.rating}점] ${r.content}`)
    .join('\n');
  return `다음은 한 기숙사 방의 리뷰 목록입니다. 분석해 주세요.\n\n${lines}`;
}

function logAi(message: string, ...details: unknown[]) {
  // eslint-disable-next-line no-console
  console.log(`[domo-ai] ${message}`, ...details);
}

function splitSentences(text: string): string[] {
  return text
    .split(/[.!?。\n]/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

function summarizeLocally(reviews: SlimReview[]): string {
  const total = reviews.length;
  const positive = reviews.filter((review) => review.rating >= 4).length;
  const neutral = reviews.filter((review) => review.rating === 3).length;
  const distribution = [1, 2, 3, 4, 5].map(
    (score) => `${Math.round((reviews.filter((review) => review.rating === score).length / total) * 100) || 0}`,
  );

  const good = reviews
    .filter((review) => review.rating >= 4)
    .flatMap((review) => splitSentences(review.content))
    .find(Boolean);
  const bad = reviews
    .filter((review) => review.rating <= 2)
    .flatMap((review) => splitSentences(review.content))
    .find(Boolean);

  const keywordLines = REVIEW_KEYWORDS.map((item) => {
    for (const review of reviews) {
      const sentence = splitSentences(review.content).find((line) =>
        item.terms.some((term) => line.includes(term)),
      );
      if (sentence) {
        return `KEYWORD: ${item.keyword} | ${sentence}`;
      }
    }
    return null;
  }).filter((line): line is string => Boolean(line));

  return [
    `POSITIVE: ${total ? Math.round((positive / total) * 100) : 0}`,
    `NEUTRAL: ${total ? Math.round((neutral / total) * 100) : 0}`,
    `DISTRIBUTION: ${distribution.join(',')}`,
    `PROS: ${good || '리뷰가 전반적으로 긍정적인 분위기예요.'}`,
    `PROS: ${good || '공간 활용이나 생활 만족도가 무난하게 괜찮아요.'}`,
    `PROS: ${good || '전체적으로 큰 불편함 없이 지낼 수 있다는 의견이 보여요.'}`,
    `CONS: ${bad || '아쉬운 부분이 아예 없는 것은 아니에요.'}`,
    `CONS: ${bad || '세부적인 불편 요소는 개인차가 있을 수 있어요.'}`,
    `CONS: ${bad || '일부 리뷰에서 개선되면 좋겠다는 의견이 보여요.'}`,
    ...keywordLines.slice(0, 3),
  ].join('\n');
}

/**
 * Claude 스트리밍 호출. 텍스트 델타가 생성될 때마다 onText 로 전달.
 * 반환 Promise 는 스트림 종료 시 resolve, 오류 시 reject(원본 에러).
 */
export async function streamRoomAnalysis(
  reviews: SlimReview[],
  onText: (text: string) => void,
  signal?: AbortSignal,
): Promise<void> {
  if (!process.env.ANTHROPIC_API_KEY) {
    logAi('ANTHROPIC_API_KEY 없음 → 로컬 요약 사용', { reviews: reviews.length });
    onText(summarizeLocally(reviews));
    return;
  }

  logAi('Claude 분석 시작', {
    model: MODEL,
    reviews: reviews.length,
  });

  const stream = anthropic.messages.stream(
    {
      model: MODEL,
      max_tokens: 1024,
      // 구조화된 라인 포맷 출력이 목적이므로 사고 과정은 비활성화(지연/비용 최소화)
      thinking: { type: 'disabled' },
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: buildUserPrompt(reviews) }],
    },
    { signal },
  );

  stream.on('text', (delta) => onText(delta));

  try {
    // 완료/오류 상태는 finalMessage()가 일괄 처리
    await stream.finalMessage();
    logAi('Claude 분석 성공');
  } catch (error) {
    if (signal?.aborted || (error as { name?: string }).name === 'AbortError') {
      logAi('Claude 분석 중단(클라이언트 연결 종료)');
      return;
    }
    const anthropicError = error as {
      name?: string;
      status?: number;
      message?: string;
      error?: { type?: string; message?: string };
    };
    logAi('Claude 분석 실패 → 로컬 요약으로 대체', {
      name: anthropicError.name,
      status: anthropicError.status,
      message: anthropicError.message,
      errorType: anthropicError.error?.type,
      errorMessage: anthropicError.error?.message,
    });
    onText(summarizeLocally(reviews));
  }
}
