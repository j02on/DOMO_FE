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

const SYSTEM_PROMPT = `당신은 기숙사 방 리뷰를 분석하는 한국어 전문가입니다.
주어진 리뷰들을 종합하여 아래 형식의 텍스트만 출력하세요. 다른 설명, 머리말, 마크다운은 절대 포함하지 마세요.

출력 형식(각 줄):
POSITIVE: <긍정 리뷰 비율, 0~100 정수>
DISTRIBUTION: <1점%>,<2점%>,<3점%>,<4점%>,<5점%>   (각 별점 비율, 정수, 합계 약 100)
PROS: <장점 한 줄, 자연스러운 한국어 한 문장>   (정확히 3줄)
CONS: <단점 한 줄, 자연스러운 한국어 한 문장>   (정확히 3줄)
KEYWORD: <키워드> | <리뷰에서 발췌한 짧은 인용 문장>   (3~5줄, 예: 청결 | 방이 깔끔해요)

규칙:
- 반드시 위 라벨(POSITIVE/DISTRIBUTION/PROS/CONS/KEYWORD)로 시작하는 줄만 출력합니다.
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

/**
 * Claude 스트리밍 호출. 텍스트 델타가 생성될 때마다 onText 로 전달.
 * 반환 Promise 는 스트림 종료 시 resolve, 오류 시 reject(원본 에러).
 */
export async function streamRoomAnalysis(
  reviews: SlimReview[],
  onText: (text: string) => void,
  signal?: AbortSignal,
): Promise<void> {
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

  // 완료/오류 상태는 finalMessage()가 일괄 처리
  await stream.finalMessage();
}
