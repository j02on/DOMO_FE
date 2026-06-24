import crypto from 'node:crypto';
import { getDb } from './mongo.js';
import { AI_ANALYSIS_CACHE_COLLECTION, recomputeRoomStats } from './store.js';
/**
 * OpenAI API 호출 계층 — 라우트/HTTP 로직과 분리.
 * API Key 는 서버 환경변수(CHATGPT_API_KEY)에서만 읽으며 클라이언트에 노출되지 않는다.
 */

const MODEL = process.env.CHATGPT_MODEL || 'gpt-4o-mini';
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
const AI_ANALYSIS_VERSION = 'v4';

export interface SlimReview {
  rating: number;
  content: string;
}

const REVIEW_KEYWORDS = [
  { keyword: '청결', terms: ['청결', '깔끔', '깨끗', '위생'] },
  { keyword: '냄새', terms: ['냄새', '악취', '쓰레기 냄새'] },
  { keyword: '먼지', terms: ['먼지', '더럽', '지저분', '머리카락'] },
  { keyword: '소음', terms: ['소음', '시끄', '조용'] },
  { keyword: '온수', terms: ['온수', '샤워', '뜨거운 물'] },
  { keyword: '벌레', terms: ['벌레', '해충'] },
  { keyword: '난방', terms: ['난방', '따뜻', '추위'] },
  { keyword: '햇빛', terms: ['햇빛', '채광', '밝'] },
  { keyword: '수납', terms: ['수납', '짐', '공간'] },
  { keyword: '위치', terms: ['위치', '강의실', '가까'] },
  { keyword: '환기', terms: ['환기', '통풍'] },
] as const;

const POSITIVE_HINTS = [
  '좋',
  '만족',
  '괜찮',
  '편하',
  '넓',
  '조용',
  '깔끔',
  '쾌적',
  '안정',
  '무난',
  '편리',
  '밝',
  '깨끗',
  '적응',
  '수월',
];

const NEGATIVE_HINTS = [
  '아쉽',
  '불편',
  '별로',
  '더럽',
  '지저분',
  '냄새',
  '벌레',
  '시끄',
  '좁',
  '답답',
  '힘들',
  '버겁',
  '지저분',
  '지저분',
  '대기',
  '고장',
  '문제',
];

const SYSTEM_PROMPT = `당신은 기숙사 방 리뷰를 분석하는 한국어 전문가입니다.
주어진 리뷰들을 종합하여 아래 형식의 텍스트만 출력하세요. 다른 설명, 머리말, 마크다운은 절대 포함하지 마세요.

출력 형식(각 줄):
POSITIVE: <긍정 리뷰 비율, 0~100 정수>
NEUTRAL: <중립 리뷰 비율, 0~100 정수>
NEGATIVE: <부정 리뷰 비율, 0~100 정수>
DISTRIBUTION: <1점%>,<2점%>,<3점%>,<4점%>,<5점%>   (각 별점 비율, 정수, 합계 약 100)
PROS: <장점 한 줄, 자연스러운 한국어 한 문장>   (정확히 3줄)
CONS: <단점 한 줄, 자연스러운 한국어 한 문장>   (정확히 3줄)
KEYWORD: <키워드> | <리뷰에서 발췌한 짧은 인용 문장>   (3~5줄, 예: 청결 | 방이 깔끔해요)

규칙:
- POSITIVE/NEUTRAL/NEGATIVE 비율은 별점이 아니라 리뷰 문장 내용만 보고 판단합니다.
- 긍정은 명확한 만족/청결/쾌적/편리 표현이 많은 경우 높게 줍니다.
- 중립은 장단점이 섞였거나 무난하다고 느껴지는 경우에 줍니다.
- 부정은 더러움/소음/냄새/불편이 분명할 때 높게 줍니다.
- 반드시 위 라벨(POSITIVE/NEUTRAL/DISTRIBUTION/PROS/CONS/KEYWORD)로 시작하는 줄만 출력합니다.
- PROS/CONS 는 각각 정확히 3줄이어야 하며, 서로 다른 핵심 포인트 3개로 요약합니다.
- PROS/CONS 는 각 줄마다 한 문장만 포함해야 합니다.
- PROS/CONS/KEYWORD 값은 반드시 완성된 한 문장으로 작성합니다.
- "방 분위기가" 같은 명사구/조각은 금지하고, 항상 주어+서술어가 있는 문장만 출력합니다.
- 인용문이 조각이면 다른 완전한 문장을 다시 선택하세요.
- 같은 문장을 반복하지 말고, 3줄이 되도록 내용을 분산해서 작성하세요.
- PROS/CONS/KEYWORD 는 반드시 제공된 리뷰 문장 안에서만 뽑아 작성합니다. 새 문장을 만들지 마세요.
- 모든 내용은 제공된 리뷰에 근거합니다. 리뷰에 없는 내용을 지어내지 마세요.
- 사고 과정이나 부연 설명을 출력하지 마세요. 위 형식의 줄만 출력하세요.`;

function buildUserPrompt(reviews: SlimReview[]): string {
  const sampledReviews = selectPromptReviews(reviews);
  const lines = sampledReviews
    .slice(0, 200)
    .map((r, i) => `${i + 1}. [${r.rating}점] ${r.content}`)
    .join('\n');
  return `다음은 한 기숙사 방의 대표 리뷰 목록입니다. 분석해 주세요.\n\n${lines}`;
}

function logAi(message: string, ...details: unknown[]) {
  // eslint-disable-next-line no-console
  console.log(`[domo-ai] ${message}`, ...details);
}

function buildReviewHash(reviews: SlimReview[]): string {
  return crypto.createHash('sha256').update(JSON.stringify(reviews)).digest('hex').slice(0, 16);
}

const PROMPT_REVIEW_LIMIT = 60;
const PROMPT_BUCKET_LIMITS: Record<number, number> = {
  1: 14,
  2: 14,
  3: 12,
  4: 10,
  5: 10,
};

function selectPromptReviews(reviews: SlimReview[]): SlimReview[] {
  if (reviews.length <= PROMPT_REVIEW_LIMIT) {
    return reviews;
  }

  const buckets = new Map<number, SlimReview[]>();
  for (const review of reviews) {
    const bucket = buckets.get(review.rating) ?? [];
    bucket.push(review);
    buckets.set(review.rating, bucket);
  }

  const selected: SlimReview[] = [];
  for (const rating of [1, 2, 3, 4, 5] as const) {
    const limit = PROMPT_BUCKET_LIMITS[rating] ?? 0;
    const bucket = buckets.get(rating) ?? [];
    selected.push(...bucket.slice(0, limit));
  }

  if (selected.length < PROMPT_REVIEW_LIMIT) {
    for (const review of reviews) {
      if (selected.length >= PROMPT_REVIEW_LIMIT) break;
      if (!selected.includes(review)) {
        selected.push(review);
      }
    }
  }

  return selected.slice(0, PROMPT_REVIEW_LIMIT);
}

function splitSentences(text: string): string[] {
  return text
    .split(/[.!?。\n]/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

function ensureSentence(text: string): string {
  const value = text.trim();
  if (!value) return value;
  if (/[.!?。]$/.test(value)) return value;
  return `${value}.`;
}

function expandSentenceLines(lines: string[]): string[] {
  return lines.flatMap((line) => splitSentences(line).map(ensureSentence));
}

function sentenceHasAny(text: string, hints: string[]): boolean {
  return hints.some((hint) => text.includes(hint));
}

function isPositiveSentence(text: string): boolean {
  return sentenceHasAny(text, POSITIVE_HINTS);
}

function isNegativeSentence(text: string): boolean {
  return sentenceHasAny(text, NEGATIVE_HINTS);
}

function summarizeLocally(reviews: SlimReview[]): string {
  const total = reviews.length;
  const positive = reviews.filter((review) => review.rating >= 4).length;
  const neutral = reviews.filter((review) => review.rating === 3).length;
  const negative = Math.max(0, total - positive - neutral);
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
    `NEGATIVE: ${total ? Math.round((negative / total) * 100) : 0}`,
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

function computeLocalFacts(reviews: SlimReview[]) {
  const goodSentences = [...new Set(
    reviews
      .filter((review) => review.rating >= 4)
      .flatMap((review) => splitSentences(review.content))
      .filter(Boolean),
  )];
  const positiveCandidates = [...new Set(
    reviews
      .filter((review) => review.rating >= 3 || /좋|만족|괜찮|편하|넓|조용|깔끔|쾌적|안정|무난|편리|밝|깨끗/.test(review.content))
      .flatMap((review) => splitSentences(review.content))
      .filter((sentence) => Boolean(sentence) && isPositiveSentence(sentence)),
  )];
  const badSentences = [...new Set(
    reviews
      .filter((review) => review.rating <= 2)
      .flatMap((review) => splitSentences(review.content))
      .filter((sentence) => Boolean(sentence) && isNegativeSentence(sentence)),
  )];
  const negativeCandidates = [...new Set(
    reviews
      .filter((review) => review.rating <= 3 || /아쉽|불편|별로|더럽|지저분|냄새|벌레|시끄|좁|답답/.test(review.content))
      .flatMap((review) => splitSentences(review.content))
      .filter((sentence) => Boolean(sentence) && isNegativeSentence(sentence) && !isPositiveSentence(sentence)),
  )];

  const keywordLines = REVIEW_KEYWORDS.map((item) => {
    for (const review of reviews) {
      const sentence = splitSentences(review.content).find((line) =>
        item.terms.some((term) => line.includes(term)),
      );
      if (sentence) {
        return { keyword: item.keyword, quote: sentence };
      }
    }
    return null;
  }).filter((line): line is { keyword: string; quote: string } => Boolean(line));

  return { goodSentences, positiveCandidates, badSentences, negativeCandidates, keywordLines };
}

function computeSentimentRatesFromRatings(reviews: SlimReview[]) {
  const total = reviews.length;
  if (total === 0) {
    return { positive: 0, neutral: 0, negative: 0 };
  }

  const positiveCount = reviews.filter((review) => review.rating >= 4).length;
  const neutralCount = reviews.filter((review) => review.rating === 3).length;
  const negativeCount = reviews.filter((review) => review.rating <= 2).length;

  const positive = Math.round((positiveCount / total) * 100);
  const neutral = Math.round((neutralCount / total) * 100);
  const negative = Math.max(0, 100 - positive - neutral);

  return { positive, neutral, negative: negativeCount > 0 ? negative : Math.max(0, 100 - positive - neutral) };
}

function computeSentimentRatesFromContent(reviews: SlimReview[]) {
  const total = reviews.length;
  if (total === 0) return { positive: 0, neutral: 0, negative: 0 };

  let positiveCount = 0;
  let neutralCount = 0;
  let negativeCount = 0;

  for (const review of reviews) {
    const text = review.content;
    const positiveHits = POSITIVE_HINTS.filter((hint) => text.includes(hint)).length;
    const negativeHits = NEGATIVE_HINTS.filter((hint) => text.includes(hint)).length;

    if (positiveHits > negativeHits) positiveCount += 1;
    else if (negativeHits > positiveHits) negativeCount += 1;
    else neutralCount += 1;
  }

  const positive = Math.round((positiveCount / total) * 100);
  const neutral = Math.round((neutralCount / total) * 100);
  const negative = Math.max(0, 100 - positive - neutral);
  return { positive, neutral, negative };
}

function normalizeSentimentRates(reviews: SlimReview[], parsed: {
  positiveRate?: number;
  neutralRate?: number;
  negativeRate?: number;
}) {
  const content = computeSentimentRatesFromContent(reviews);
  let positive = parsed.positiveRate ?? content.positive;
  let neutral = parsed.neutralRate ?? content.neutral;
  let negative = parsed.negativeRate ?? content.negative;
  const sum = positive + neutral + negative;

  if (sum !== 100 && sum > 0) {
    const scale = 100 / sum;
    positive = Math.round(positive * scale);
    neutral = Math.round(neutral * scale);
    negative = Math.max(0, 100 - positive - neutral);
  }

  return { positive, neutral, negative };
}

function pushUnique(list: string[], value: string) {
  const next = ensureSentence(value);
  if (!list.includes(next)) list.push(next);
}

function pushUniqueKeyword(list: { keyword: string; quote: string }[], item: { keyword: string; quote: string }) {
  const next = { keyword: item.keyword, quote: ensureSentence(item.quote) };
  if (!list.some((entry) => entry.keyword === next.keyword && entry.quote === next.quote)) {
    list.push(next);
  }
}

function isDirtyRoom(reviews: SlimReview[]): boolean {
  return reviews.some((review) =>
    ['먼지', '더럽', '지저분', '냄새', '악취', '벌레', '쓰레기'].some((term) => review.content.includes(term)),
  );
}

function parseGeminiAnalysis(rawText: string) {
  const parsed = {
    positiveRate: undefined as number | undefined,
    neutralRate: undefined as number | undefined,
    negativeRate: undefined as number | undefined,
    distribution: undefined as number[] | undefined,
    pros: [] as string[],
    cons: [] as string[],
    keywords: [] as { keyword: string; quote: string }[],
  };

  for (const rawLine of rawText.split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;
    const [tag, ...rest] = line.split(':');
    const value = rest.join(':').trim();

    switch (tag.trim().toUpperCase()) {
      case 'POSITIVE': {
        const parsedValue = Number(value);
        if (!Number.isNaN(parsedValue)) parsed.positiveRate = parsedValue;
        break;
      }
      case 'NEUTRAL': {
        const parsedValue = Number(value);
        if (!Number.isNaN(parsedValue)) parsed.neutralRate = parsedValue;
        break;
      }
      case 'NEGATIVE': {
        const parsedValue = Number(value);
        if (!Number.isNaN(parsedValue)) parsed.negativeRate = parsedValue;
        break;
      }
      case 'DISTRIBUTION': {
        const parts = value.split(',').map((item) => Number(item.trim()));
        if (parts.length === 5 && parts.every((item) => !Number.isNaN(item))) {
          parsed.distribution = parts;
        }
        break;
      }
      case 'PROS':
        if (value) parsed.pros.push(value);
        break;
      case 'CONS':
        if (value) parsed.cons.push(value);
        break;
      case 'KEYWORD': {
        const [keyword, quote] = value.split('|').map((item) => item.trim());
        if (keyword && quote) parsed.keywords.push({ keyword, quote });
        break;
      }
    }
  }

  return parsed;
}

function buildNormalizedAnalysis(rawText: string, reviews: SlimReview[]): string {
  const total = reviews.length;
  const parsed = parseGeminiAnalysis(rawText);
  const local = computeLocalFacts(reviews);
  const dirty = isDirtyRoom(reviews);

  const { positive, neutral, negative } = normalizeSentimentRates(reviews, parsed);
  const distribution =
    parsed.distribution ??
    [1, 2, 3, 4, 5].map(
      (score) => Math.round((reviews.filter((review) => review.rating === score).length / total) * 100) || 0,
    );

  const pros = expandSentenceLines(parsed.pros);
  for (const sentence of local.goodSentences) {
    if (pros.length >= 3) break;
    pushUnique(pros, sentence);
  }
  for (const sentence of local.positiveCandidates) {
    if (pros.length >= 3) break;
    pushUnique(pros, sentence);
  }
  const uniquePros = [...new Set(pros)].slice(0, 3);

  const cons = expandSentenceLines(parsed.cons);
  for (const sentence of local.badSentences) {
    if (cons.length >= 3) break;
    pushUnique(cons, sentence);
  }
  for (const sentence of local.negativeCandidates) {
    if (cons.length >= 3) break;
    pushUnique(cons, sentence);
  }
  const uniqueCons = [...new Set(cons)].slice(0, 3);

  const keywords: { keyword: string; quote: string }[] = [];
  for (const item of parsed.keywords) {
    pushUniqueKeyword(keywords, item);
  }
  if (dirty) {
    const dirtyPriority = local.keywordLines.filter((item) => ['청결', '냄새', '먼지', '벌레'].includes(item.keyword));
    for (const item of dirtyPriority) {
      if (keywords.length >= 5) break;
      pushUniqueKeyword(keywords, item);
    }
  }
  for (const item of local.keywordLines) {
    if (keywords.length >= 5) break;
    pushUniqueKeyword(keywords, item);
  }
  for (const item of REVIEW_KEYWORDS) {
    if (keywords.length >= 5) break;
    if (!keywords.some((keyword) => keyword.keyword === item.keyword)) {
      pushUniqueKeyword(keywords, { keyword: item.keyword, quote: `${item.keyword} 관련 리뷰가 보여요` });
    }
  }

  return [
    `POSITIVE: ${positive}`,
    `NEUTRAL: ${neutral}`,
    `NEGATIVE: ${negative}`,
    `DISTRIBUTION: ${distribution.join(',')}`,
    ...uniquePros.map((line) => `PROS: ${line}`),
    ...uniqueCons.map((line) => `CONS: ${line}`),
    ...keywords.slice(0, 5).map((item) => `KEYWORD: ${item.keyword} | ${item.quote}`),
  ].join('\n');
}

function extractTextFromGeminiResponse(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return '';
  const data = payload as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  return (
    data.candidates
      ?.flatMap((candidate) => candidate.content?.parts ?? [])
      .map((part) => part.text ?? '')
      .join('')
      .trim() ?? ''
  );
}

async function emitLines(text: string, onText: (chunk: string) => void, signal?: AbortSignal) {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    if (signal?.aborted) return;
    onText(`${line}\n`);
    await Promise.resolve();
  }
}

type OpenAIResult = {
  text: string;
  usedFallback: boolean;
  reason?: string;
};

const OPENAI_RETRY_STATUSES = new Set([429, 503]);
const OPENAI_MAX_RETRIES = 2;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfter(headerValue: string | null): number | null {
  if (!headerValue) return null;
  const seconds = Number(headerValue);
  if (!Number.isNaN(seconds) && seconds > 0) return seconds * 1000;
  const date = Date.parse(headerValue);
  if (!Number.isNaN(date)) return Math.max(0, date - Date.now());
  return null;
}

async function callOpenAI(reviews: SlimReview[]): Promise<OpenAIResult> {
  const apiKey = process.env.CHATGPT_API_KEY;
  if (!apiKey) {
    return { text: summarizeLocally(reviews), usedFallback: true, reason: 'missing_api_key' };
  }

  const url = OPENAI_API_URL;
  const requestBody = JSON.stringify({
    model: MODEL,
    messages: [
      {
        role: 'system',
        content: SYSTEM_PROMPT,
      },
      {
        role: 'user',
        content: buildUserPrompt(reviews),
      },
    ],
    temperature: 0.2,
    max_tokens: 512,
  });

  let lastFailureReason = 'unknown';

  for (let attempt = 0; attempt <= OPENAI_MAX_RETRIES; attempt += 1) {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: requestBody,
    });

    if (response.ok) {
      const payload = (await response.json()) as {
        choices?: Array<{
          message?: { content?: string };
        }>;
      };
      const text = payload.choices?.[0]?.message?.content?.trim() ?? '';
      if (!text) {
        return { text: summarizeLocally(reviews), usedFallback: true, reason: 'empty_response' };
      }
      return { text, usedFallback: false };
    }

    const message = await response.text().catch(() => '');
    const retryAfter = parseRetryAfter(response.headers.get('retry-after'));
    lastFailureReason = `http_${response.status}:${message.slice(0, 160)}`;

    if (!OPENAI_RETRY_STATUSES.has(response.status) || attempt === OPENAI_MAX_RETRIES) {
      return {
        text: summarizeLocally(reviews),
        usedFallback: true,
        reason: lastFailureReason,
      };
    }

    const delayMs = retryAfter ?? 800 * (attempt + 1);
    logAi('OpenAI 재시도 대기', {
      model: MODEL,
      attempt: attempt + 1,
      delayMs,
      reason: lastFailureReason,
    });
    await sleep(delayMs);
  }

  return {
    text: summarizeLocally(reviews),
    usedFallback: true,
    reason: lastFailureReason,
  };
}

export async function streamRoomAnalysis(
  roomId: string,
  reviews: SlimReview[],
  onText: (text: string) => void,
  signal?: AbortSignal,
): Promise<void> {
  if (signal?.aborted) return;

  const reviewHash = buildReviewHash(reviews);
  const cacheKey = `openai:${AI_ANALYSIS_VERSION}:${MODEL}:${roomId}:${reviewHash}`;
  const db = await getDb();
  const cache = db.collection<{
    cacheKey: string;
    roomId: string;
    reviewHash: string;
    text: string;
    source: 'openai' | 'fallback';
    createdAt: Date;
    updatedAt: Date;
  }>(AI_ANALYSIS_CACHE_COLLECTION);

  const cached = await cache.findOne({ cacheKey });
  if (cached?.text) {
    if (cached.source === 'fallback') {
      await cache.deleteOne({ cacheKey });
    } else {
      logAi('AI 캐시 히트', { roomId, reviews: reviews.length, source: cached.source });
      onText(cached.text);
      return;
    }
  }

  const apiKey = process.env.CHATGPT_API_KEY;
  if (!apiKey) {
    const text = summarizeLocally(reviews);
    logAi('CHATGPT_API_KEY 없음 → 로컬 요약 사용', { roomId, reviews: reviews.length });
    onText(text);
    return;
  }

  logAi('OpenAI 분석 시작', {
    roomId,
    model: MODEL,
    reviews: reviews.length,
  });

  try {
    const result = await callOpenAI(reviews);
    if (result.usedFallback) {
      logAi('OpenAI 응답 실패/제한 → 로컬 요약으로 대체', {
        roomId,
        reason: result.reason,
        reviews: reviews.length,
      });
    }
    const text = buildNormalizedAnalysis(result.text, reviews);
    if (signal?.aborted) {
      logAi('OpenAI 분석 중단(클라이언트 연결 종료)');
      return;
    }
    await emitLines(text, onText, signal);
    if (!result.usedFallback) {
      await cache.updateOne(
        { cacheKey },
        {
          $set: {
            cacheKey,
            roomId,
            reviewHash,
            text,
            source: 'openai',
            updatedAt: new Date(),
          },
          $setOnInsert: { createdAt: new Date() },
        },
        { upsert: true },
      );
      await recomputeRoomStats(roomId, db);
    }
    logAi(result.usedFallback ? '로컬 요약 전송 완료' : 'OpenAI 분석 성공');
  } catch (error) {
    if (signal?.aborted || (error as { name?: string }).name === 'AbortError') {
      logAi('OpenAI 분석 중단(클라이언트 연결 종료)');
      return;
    }
    const text = buildNormalizedAnalysis(summarizeLocally(reviews), reviews);
    logAi('OpenAI 분석 실패 → 로컬 요약으로 대체', {
      roomId,
      name: (error as { name?: string }).name,
      message: (error as { message?: string }).message,
    });
    await emitLines(text, onText, signal);
  }
}
