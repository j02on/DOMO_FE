import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import cors from 'cors';
import { streamRoomAnalysis, type SlimReview } from './anthropic.js';
import { authCookieNames, buildAuthCookie } from './auth.js';
import { store } from './store.js';

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));

const PORT = Number(process.env.SERVER_PORT) || 8787;
const DSM_DOMAIN = '@dsm.hs.kr';

function normalizeEmail(email: unknown): string | null {
  return typeof email === 'string' ? email.trim().toLowerCase() : null;
}

function isDsmEmail(email: string): boolean {
  return email.endsWith(DSM_DOMAIN);
}

function setAuthCookies(res: Response, token: string, refreshToken: string) {
  const accessCookie = `${authCookieNames.access}=${encodeURIComponent(token)}`;
  const refreshCookie = `${authCookieNames.refresh}=${encodeURIComponent(refreshToken)}`;
  res.setHeader('Set-Cookie', [
    buildAuthCookie(accessCookie, 60 * 15),
    buildAuthCookie(refreshCookie, 60 * 60 * 24 * 30),
  ]);
}

function clearAuthCookies(res: Response) {
  res.setHeader('Set-Cookie', [
    `${authCookieNames.access}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
    `${authCookieNames.refresh}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
  ]);
}

function sendAuthError(res: Response, error: { status: number; code: string; message: string }) {
  return res.status(error.status).json({ code: error.code, message: error.message });
}

function isErrorResult<T extends object>(result: T | { error: { status: number; code: string; message: string } }): result is {
  error: { status: number; code: string; message: string };
} {
  return typeof result === 'object' && result !== null && 'error' in result;
}

// 헬스 체크
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// 헬스 체크
app.get('/api/ai/health', (_req, res) => {
  res.json({ ok: true, hasKey: !!process.env.CHATGPT_API_KEY });
});

app.post('/api/auth/email-code', async (req: Request, res: Response) => {
  const email = normalizeEmail(req.body?.email);
  if (!email || !isDsmEmail(email)) {
    return res.status(400).json({
      code: 'INVALID_DOMAIN',
      message: 'DSM 계정으로만 가입할 수 있습니다.',
    });
  }

  const result = await store.requestEmailCode(email);
  return res.json(result);
});

app.post('/api/auth/verify-code', async (req: Request, res: Response) => {
  const email = normalizeEmail(req.body?.email);
  const code = typeof req.body?.code === 'string' ? req.body.code : '';

  if (!email || !code) {
    return res.status(400).json({
      code: 'INVALID_INPUT',
      message: '이메일과 인증코드를 입력해 주세요.',
    });
  }

  const result = await store.verifyEmailCode(email, code);
  if (!result.verified) {
    return res.status(400).json({
      code: 'INVALID_CODE',
      message: '인증코드가 올바르지 않습니다.',
    });
  }

  return res.json(result);
});

app.post('/api/auth/signup', async (req: Request, res: Response) => {
  const email = normalizeEmail(req.body?.email);
  const code = typeof req.body?.code === 'string' ? req.body.code : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !code || !password) {
    return res.status(400).json({
      code: 'INVALID_INPUT',
      message: '필수 항목을 입력해 주세요.',
    });
  }

  const result = await store.signup(email, password, code);
  if (isErrorResult(result)) {
    return sendAuthError(res, result.error);
  }
  setAuthCookies(res, result.token, store.issueRefresh(result.user));
  return res.json(result);
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  const email = normalizeEmail(req.body?.email);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    return res.status(400).json({
      code: 'INVALID_INPUT',
      message: '이메일과 비밀번호를 입력해 주세요.',
    });
  }

  const result = await store.login(email, password);
  if (isErrorResult(result)) {
    return sendAuthError(res, result.error);
  }
  setAuthCookies(res, result.token, store.issueRefresh(result.user));
  return res.json(result);
});

app.get('/api/auth/me', async (req: Request, res: Response) => {
  const user = await store.getMe(req.header('authorization'), req.header('cookie'));
  if (!user) {
    return res.status(401).json({ code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' });
  }
  return res.json({ user });
});

app.post('/api/auth/refresh', async (req: Request, res: Response) => {
  const result = await store.refreshAuth(req.header('cookie'));
  if (isErrorResult(result)) {
    clearAuthCookies(res);
    return sendAuthError(res, result.error);
  }
  setAuthCookies(res, result.token, store.issueRefresh(result.user));
  return res.json(result);
});

app.post('/api/auth/logout', (_req: Request, res: Response) => {
  clearAuthCookies(res);
  return res.json({ ok: true });
});

app.get('/api/rooms', async (req: Request, res: Response) => {
  const gender = req.query.gender;
  const q = typeof req.query.q === 'string' ? req.query.q : undefined;
  const page = typeof req.query.page === 'string' ? Number(req.query.page) : undefined;

  const result = await store.getRooms({
    gender: gender === 'male' || gender === 'female' ? gender : undefined,
    q,
    page,
  });
  return res.json(result);
});

app.get('/api/rooms/:id', async (req: Request, res: Response) => {
  const room = await store.getRoom(req.params.id);
  if (!room) {
    return res.status(404).json({ code: 'NOT_FOUND', message: '방을 찾을 수 없습니다.' });
  }
  return res.json(room);
});

app.get('/api/rooms/:id/compare', async (req: Request, res: Response) => {
  return res.json(await store.getCompareRooms(req.params.id));
});

app.get('/api/rooms/:id/reviews', async (req: Request, res: Response) => {
  const sort = req.query.sort === 'oldest' || req.query.sort === 'popular' ? req.query.sort : 'recent';
  const keyword = typeof req.query.keyword === 'string' ? req.query.keyword : undefined;
  return res.json(await store.getReviews(req.params.id, sort, req.header('authorization'), req.header('cookie'), keyword));
});

app.post('/api/rooms/:id/reviews', async (req: Request, res: Response) => {
  const rating = Number(req.body?.rating);
  const content = typeof req.body?.content === 'string' ? req.body.content : '';

  const result = await store.createReview(
    req.params.id,
    {
      rating,
      content,
    },
    req.header('authorization'),
    req.header('cookie'),
  );

  if (isErrorResult(result)) {
    return sendAuthError(res, result.error);
  }
  return res.status(201).json(result);
});

app.post('/api/reviews/:id/helpful', async (req: Request, res: Response) => {
  const result = await store.toggleHelpful(req.params.id, req.header('authorization'), req.header('cookie'));
  if (isErrorResult(result)) {
    return sendAuthError(res, result.error);
  }
  return res.json(result);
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

  // 클라이언트 연결 종료 시 OpenAI 호출도 취소
  const controller = new AbortController();
  req.on('aborted', () => {
    // eslint-disable-next-line no-console
    console.log('[domo-ai] AI 요청이 클라이언트에서 중단됨');
    controller.abort();
  });
  req.on('close', () => {
    // eslint-disable-next-line no-console
    console.log('[domo-ai] AI 요청 연결 종료');
  });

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
      req.params.id,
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
  if (typeof err === 'object' && err !== null && 'status' in err) {
    const status = typeof (err as { status?: unknown }).status === 'number' ? (err as { status: number }).status : 500;
    if (status === 429) {
      return { status, code: 'RATE_LIMIT', message: 'AI 사용량이 많아 잠시 후 다시 시도해 주세요.' };
    }
    if (status === 401) {
      return { status, code: 'AUTH', message: 'AI 인증에 실패했습니다. API Key 를 확인해 주세요.' };
    }
    return { status, code: 'AI_ERROR', message: 'AI 분석 중 오류가 발생했습니다.' };
  }
  return { status: 500, code: 'UNKNOWN', message: 'AI 분석 중 알 수 없는 오류가 발생했습니다.' };
}

async function main() {
  try {
    await store.init();
  } catch (error) {
    // eslint-disable-next-line no-console
    console.warn('[domo-ai] MongoDB 초기화 실패 — 서버는 시작하지만 DB 요청은 실패할 수 있습니다.', error);
  }
  app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`[domo-ai] AI 프록시 서버 실행 → http://localhost:${PORT}`);
    if (!process.env.CHATGPT_API_KEY) {
      // eslint-disable-next-line no-console
      console.warn('[domo-ai] 경고: CHATGPT_API_KEY 가 설정되지 않았습니다. .env 를 확인하세요.');
    }
  });
}

void main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('[domo-ai] 서버 초기화 실패', error);
  process.exit(1);
});
