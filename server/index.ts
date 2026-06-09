import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import cors from 'cors';
import Anthropic from '@anthropic-ai/sdk';
import { streamRoomAnalysis, type SlimReview } from './anthropic.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const PORT = Number(process.env.SERVER_PORT) || 8787;

// 헬스 체크
app.get('/api/ai/health', (_req, res) => {
  res.json({ ok: true, hasKey: !!process.env.ANTHROPIC_API_KEY });
});

/**
 * 방 리뷰 분석 스트리밍 엔드포인트 (SSE).
 * 요청 body: { reviews: [{ rating, content }] }
 * 응답: text/event-stream — `data: <JSON-encoded text chunk>\n\n`, 종료 시 `data: [DONE]`.
 */
app.post('/api/ai/rooms/:id/analyze/stream', async (req: Request, res: Response) => {
  const reviews = (req.body?.reviews ?? []) as SlimReview[];

  // 입력 검증
  if (!Array.isArray(reviews) || reviews.length === 0) {
    return res.status(400).json({ code: 'INVALID_INPUT', message: '리뷰 데이터가 비어 있습니다.' });
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return res
      .status(500)
      .json({ code: 'NO_API_KEY', message: '서버에 ANTHROPIC_API_KEY 가 설정되지 않았습니다.' });
  }

  // 클라이언트 연결 종료 시 Claude 호출도 취소
  const controller = new AbortController();
  req.on('close', () => controller.abort());

  let started = false;
  const startSse = () => {
    if (started) return;
    started = true;
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
  };

  try {
    await streamRoomAnalysis(
      reviews,
      (text) => {
        startSse();
        // 개행/특수문자 보존을 위해 JSON 문자열로 인코딩
        res.write(`data: ${JSON.stringify(text)}\n\n`);
      },
      controller.signal,
    );
    startSse();
    res.write('data: [DONE]\n\n');
    res.end();
  } catch (err) {
    // 사용자 취소
    if (controller.signal.aborted) {
      return res.end();
    }

    const { status, code, message } = normalizeError(err);

    if (!started) {
      // 아직 스트림 시작 전 → 일반 JSON 에러로 응답(클라이언트가 재시도 판단)
      return res.status(status).json({ code, message });
    }
    // 스트리밍 중 오류 → SSE 이벤트로 알리고 종료
    res.write(`event: error\ndata: ${JSON.stringify({ code, message })}\n\n`);
    res.write('data: [DONE]\n\n');
    res.end();
  }
});

function normalizeError(err: unknown): { status: number; code: string; message: string } {
  if (err instanceof Anthropic.RateLimitError) {
    return { status: 429, code: 'RATE_LIMIT', message: 'AI 사용량이 많아 잠시 후 다시 시도해 주세요.' };
  }
  if (err instanceof Anthropic.AuthenticationError) {
    return { status: 401, code: 'AUTH', message: 'AI 인증에 실패했습니다. API Key 를 확인해 주세요.' };
  }
  if (err instanceof Anthropic.APIError) {
    return { status: err.status ?? 500, code: 'AI_ERROR', message: 'AI 분석 중 오류가 발생했습니다.' };
  }
  return { status: 500, code: 'UNKNOWN', message: 'AI 분석 중 알 수 없는 오류가 발생했습니다.' };
}

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`[domo-ai] AI 프록시 서버 실행 → http://localhost:${PORT}`);
  if (!process.env.ANTHROPIC_API_KEY) {
    // eslint-disable-next-line no-console
    console.warn('[domo-ai] 경고: ANTHROPIC_API_KEY 가 설정되지 않았습니다. .env 를 확인하세요.');
  }
});
