import type { Gender, Review, RoomDetail, RoomTag } from '@/types';

// ── 테스트 데이터 생성 (README: 실제 리뷰 부족 시 테스트 데이터 작성) ──

const TAG_POOL: RoomTag[] = [
  { label: '시설 깔끔', tone: 'filled' },
  { label: '벌레 없음', tone: 'light' },
  { label: '햇빛 잘 듦', tone: 'light' },
  { label: '조용함', tone: 'light' },
  { label: '수납 넉넉', tone: 'light' },
];

const SAMPLE_AUTHORS = ['박지연', '김도현', '이서윤', '최민준', '정하늘', '윤지우', '강시우', '한예린'];

const SAMPLE_CONTENTS = [
  '창문이 커서 낮에 햇빛이 잘 들어와요. 방이 답답하지 않고 생각보다 밝아서 좋았습니다. 복도 끝쪽이라 생활할 때 조용한 편이에요.',
  '수납공간이 넉넉해서 짐 정리하기 편해요. 룸메이트랑 지내기에도 공간이 충분합니다. 전반적으로 만족도가 높은 방이에요.',
  '밤에 가끔 복도 소음이 들리긴 하지만 크게 신경 쓰이는 정도는 아니에요. 온수도 잘 나오고 청소 상태도 깔끔합니다.',
  '난방이 잘 되어서 겨울에도 따뜻하게 지냈어요. 위치가 편리해서 강의실까지 이동이 빠릅니다.',
  '벌레가 거의 없어서 좋았어요. 다만 환기를 자주 해줘야 하는 점은 참고하세요. 그래도 추천하는 방입니다.',
  '책상 조명이 밝아서 공부하기 좋아요. 콘센트 위치도 적당하고 와이파이도 잘 잡힙니다.',
];

function makeReviews(roomId: string, count: number): Review[] {
  const reviews: Review[] = [];
  for (let i = 0; i < count; i++) {
    const rating = ((i * 7 + 3) % 5) + 1;
    const daysAgo = i * 2 + (roomId.charCodeAt(roomId.length - 1) % 5);
    reviews.push({
      id: `${roomId}-r${i + 1}`,
      roomId,
      authorName: SAMPLE_AUTHORS[i % SAMPLE_AUTHORS.length],
      authorAvatarUrl: null,
      rating,
      content: SAMPLE_CONTENTS[i % SAMPLE_CONTENTS.length],
      helpfulCount: (i * 13) % 120,
      helpedByMe: false,
      createdAt: new Date(Date.UTC(2026, 4, 30) - daysAgo * 86_400_000).toISOString(),
    });
  }
  return reviews;
}

function buildRoom(index: number): RoomDetail {
  const gender: Gender = index % 2 === 0 ? 'male' : 'female';
  const floor = 1 + (index % 5);
  const num = `${floor}0${(index % 9) + 1}`;
  const roomNumber = `${num}호`;
  const capacity = (index % 3) + 2; // 2~4인실
  const rating = Math.round((3 + ((index * 0.37) % 2)) * 10) / 10;
  const positiveRate = 60 + ((index * 7) % 35);
  const tagCount = 2 + (index % 2);
  return {
    id: `room-${index + 1}`,
    name: `기숙사 ${roomNumber}`,
    roomNumber,
    gender,
    capacity,
    thumbnailUrl: null,
    imageUrl: null,
    tags: TAG_POOL.slice(0, tagCount),
    rating,
    positiveRate,
    reviewCount: 0, // 아래에서 채움
  };
}

export const rooms: RoomDetail[] = Array.from({ length: 24 }, (_, i) => buildRoom(i));

export const reviewsByRoom: Record<string, Review[]> = {};
rooms.forEach((room, i) => {
  const list = makeReviews(room.id, 6 + (i % 7));
  reviewsByRoom[room.id] = list;
  room.reviewCount = list.length;
});
