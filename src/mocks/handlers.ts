import { http, HttpResponse, delay } from 'msw';
import type { CreateReviewInput, Review, ReviewSort, RoomSummary } from '@/types';
import { rooms, reviewsByRoom } from './data';

const PAGE_SIZE = 12;

function toSummary(r: (typeof rooms)[number]): RoomSummary {
  const { imageUrl: _img, reviewCount: _rc, ...summary } = r;
  return summary;
}

function sortReviews(list: Review[], sort: ReviewSort): Review[] {
  const copy = [...list];
  switch (sort) {
    case 'oldest':
      return copy.sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
    case 'popular':
      return copy.sort((a, b) => b.helpfulCount - a.helpfulCount);
    case 'recent':
    default:
      return copy.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }
}

export const handlers = [
  // ── 인증 ───────────────────────────────────────────
  http.post('/api/auth/email-code', async () => {
    await delay(600);
    return HttpResponse.json({ sent: true, ttl: 300 });
  }),

  http.post('/api/auth/verify-code', async ({ request }) => {
    await delay(400);
    const { code } = (await request.json()) as { code: string };
    // mock: 6자리면 통과
    if (!code || code.length < 4) {
      return HttpResponse.json(
        { code: 'INVALID_CODE', message: '인증코드가 올바르지 않습니다.' },
        { status: 400 },
      );
    }
    return HttpResponse.json({ verified: true });
  }),

  http.post('/api/auth/signup', async ({ request }) => {
    await delay(600);
    const { email } = (await request.json()) as { email: string };
    if (!email?.endsWith('@dsm.hs.kr')) {
      return HttpResponse.json(
        { code: 'INVALID_DOMAIN', message: 'DSM 계정으로만 가입할 수 있습니다.' },
        { status: 400 },
      );
    }
    return HttpResponse.json({
      token: 'mock-token-' + Date.now(),
      user: { id: 'u1', email, name: email.split('@')[0] },
    });
  }),

  http.post('/api/auth/login', async ({ request }) => {
    await delay(500);
    const { email } = (await request.json()) as { email: string; password: string };
    if (!email?.endsWith('@dsm.hs.kr')) {
      return HttpResponse.json(
        { code: 'INVALID_DOMAIN', message: 'DSM 계정으로만 로그인할 수 있습니다.' },
        { status: 400 },
      );
    }
    return HttpResponse.json({
      token: 'mock-token-' + Date.now(),
      user: { id: 'u1', email, name: email.split('@')[0] },
    });
  }),

  // ── 방 ─────────────────────────────────────────────
  http.get('/api/rooms', async ({ request }) => {
    await delay(500);
    const url = new URL(request.url);
    const gender = url.searchParams.get('gender');
    const q = url.searchParams.get('q')?.trim() ?? '';
    const page = Number(url.searchParams.get('page') ?? '1');

    let filtered = rooms;
    if (gender === 'male' || gender === 'female') {
      filtered = filtered.filter((r) => r.gender === gender);
    }
    if (q) {
      filtered = filtered.filter((r) => r.name.includes(q) || r.roomNumber.includes(q));
    }

    const start = (page - 1) * PAGE_SIZE;
    const items = filtered.slice(start, start + PAGE_SIZE).map(toSummary);
    return HttpResponse.json({
      items,
      page,
      hasNext: start + PAGE_SIZE < filtered.length,
      total: filtered.length,
    });
  }),

  http.get('/api/rooms/:id', async ({ params }) => {
    await delay(400);
    const room = rooms.find((r) => r.id === params.id);
    if (!room) {
      return HttpResponse.json({ code: 'NOT_FOUND', message: '방을 찾을 수 없습니다.' }, { status: 404 });
    }
    return HttpResponse.json(room);
  }),

  http.get('/api/rooms/:id/compare', async ({ params }) => {
    await delay(400);
    const room = rooms.find((r) => r.id === params.id);
    if (!room) return HttpResponse.json([], { status: 200 });
    // 같은 성별의 다른 방 4개를 비교 대상으로
    const compare = rooms
      .filter((r) => r.gender === room.gender && r.id !== room.id)
      .slice(0, 4)
      .map(toSummary);
    return HttpResponse.json(compare);
  }),

  // ── 리뷰 ───────────────────────────────────────────
  http.get('/api/rooms/:id/reviews', async ({ params, request }) => {
    await delay(400);
    const url = new URL(request.url);
    const sort = (url.searchParams.get('sort') ?? 'recent') as ReviewSort;
    const list = reviewsByRoom[params.id as string] ?? [];
    return HttpResponse.json({
      items: sortReviews(list, sort),
      page: 1,
      hasNext: false,
      total: list.length,
    });
  }),

  http.post('/api/rooms/:id/reviews', async ({ params, request }) => {
    await delay(600);
    const body = (await request.json()) as CreateReviewInput;
    if (!body.rating || !body.content?.trim()) {
      return HttpResponse.json(
        { code: 'INVALID_INPUT', message: '별점과 내용을 입력해 주세요.' },
        { status: 400 },
      );
    }
    const roomId = params.id as string;
    const list = reviewsByRoom[roomId] ?? (reviewsByRoom[roomId] = []);
    const review: Review = {
      id: `${roomId}-r${list.length + 1}-${Date.now()}`,
      roomId,
      authorName: '나',
      authorAvatarUrl: null,
      rating: body.rating,
      content: body.content.trim(),
      helpfulCount: 0,
      helpedByMe: false,
      createdAt: new Date().toISOString(),
    };
    list.unshift(review);
    const room = rooms.find((r) => r.id === roomId);
    if (room) room.reviewCount = list.length;
    return HttpResponse.json(review, { status: 201 });
  }),

  http.post('/api/reviews/:id/helpful', async ({ params }) => {
    await delay(200);
    const reviewId = params.id as string;
    for (const list of Object.values(reviewsByRoom)) {
      const review = list.find((r) => r.id === reviewId);
      if (review) {
        review.helpedByMe = !review.helpedByMe;
        review.helpfulCount += review.helpedByMe ? 1 : -1;
        return HttpResponse.json({
          helpfulCount: review.helpfulCount,
          helpedByMe: review.helpedByMe,
        });
      }
    }
    return HttpResponse.json({ code: 'NOT_FOUND', message: '리뷰를 찾을 수 없습니다.' }, { status: 404 });
  }),
];
