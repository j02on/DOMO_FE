import type {
  AuthResponse,
  CreateReviewInput,
  Gender,
  Paginated,
  Review,
  ReviewSort,
  RoomDetail,
  RoomSummary,
  RoomTag,
  User,
} from '../src/types/index.js';
import { sendVerificationCode } from './email.js';
import { getDb } from './mongo.js';
import {
  authCookieNames,
  extractBearerToken,
  hashPassword,
  issueJwt,
  verifyJwt,
  verifyPassword,
} from './auth.js';
import type { Db } from 'mongodb';

const ROOM_IMAGE = '/images/dorm-room.png';
const PAGE_SIZE = 12;
const EMAIL_TTL_SECONDS = 300;
const ROOM_REVIEW_SEED_BASE = 204;

const ROOM_COLLECTION = 'rooms';
const REVIEW_COLLECTION = 'reviews';
const USER_COLLECTION = 'users';
const VERIFICATION_COLLECTION = 'verifications';
export const AI_ANALYSIS_CACHE_COLLECTION = 'room_ai_cache';
const RESET_DB_ON_START = process.env.RESET_DB_ON_START === 'true';

interface StoredReview extends Review {
  helpfulBy: string[];
}

interface StoredUserRecord {
  user: User;
  salt: string;
  passwordHash: string;
}

interface VerificationRecord {
  email: string;
  code: string;
  expiresAt: Date;
  verified: boolean;
}

interface ReviewKeyword {
  keyword: string;
  terms: string[];
}

interface RoomTheme {
  previewKeywords: string[];
  tags: RoomTag[];
  ratings: number[];
  positives: string[];
  negatives: string[];
  neutral: string[];
}

type ErrorResponse = { error: { status: number; code: string; message: string } };

const REVIEW_KEYWORDS: ReviewKeyword[] = [
  { keyword: '청결', terms: ['청결', '깔끔', '깨끗', '위생'] },
  { keyword: '소음', terms: ['소음', '시끄', '조용'] },
  { keyword: '온수', terms: ['온수', '샤워', '뜨거운 물'] },
  { keyword: '벌레', terms: ['벌레', '해충'] },
  { keyword: '난방', terms: ['난방', '따뜻', '추위'] },
  { keyword: '햇빛', terms: ['햇빛', '채광', '밝'] },
  { keyword: '수납', terms: ['수납', '짐', '공간'] },
  { keyword: '위치', terms: ['위치', '강의실', '가까'] },
  { keyword: '환기', terms: ['환기', '통풍'] },
];

const SAMPLE_AUTHORS = ['박지연', '김도현', '이서윤', '최민준', '정하늘', '윤지우', '강시우', '한예린'];
const REVIEW_OPENERS = [
  '첫 주 생활 기준으로 보면',
  '아침에 방에 들어가면',
  '저녁 시간대에 사용해 보면',
  '시험기간에 지내 보니',
  '주말 기준으로 말하면',
  '비가 오는 날에는',
  '날씨가 더운 날에는',
  '창문 쪽에 앉아 보면',
  '룸메이트와 같이 지내면',
  '청소 직후에 보면',
  '조명이 켜진 상태에서는',
  '불을 끄고 쉬어 보면',
  '샤워를 마친 뒤에는',
  '통학 전후로는',
  '늦은 밤에는',
  '수납을 정리할 때는',
  '책상에 앉아서 공부하면',
  '환기를 자주 하면',
  '겨울철에는',
  '여름철에는',
  '새 학기 적응기에는',
];
const MALE_ROOM_INTROS = [
  '창가 쪽 자리라',
  '복도 끝이라',
  '책상 위치가 좋아서',
  '침대 동선이 넓어서',
  '문 쪽 공간이 깔끔해서',
  '조명 위치가 잘 잡혀서',
  '환기하기 편해서',
  '수납장이 넉넉해서',
  '침대 높이가 적당해서',
  '밤에 조용한 편이라',
  '출입 동선이 단순해서',
  '주말에 쉬기 좋아서',
];
const FEMALE_ROOM_INTROS = [
  '정돈된 느낌이 강해서',
  '샤워 동선이 편해서',
  '수납 공간이 넓어서',
  '침대 주변이 넉넉해서',
  '책상 앞 공간이 좋아서',
  '환기시키기 쉬워서',
  '햇빛이 잘 들어서',
  '조용한 분위기라',
  '정리 습관이 잘 맞아서',
  '복도 소음이 적어서',
  '아침 준비가 편해서',
  '생활 루틴이 안정적이라',
];
const MALE_ROOM_NEGATIVES = [
  '복도 쪽 소리가 밤에 조금 더 들릴 때가 있어요.',
  '환기를 늦게 하면 공기가 답답해져요.',
  '청소를 미뤄두면 먼지가 금방 보이는 편이에요.',
  '샤워 시간대가 겹치면 조금 번잡해요.',
  '책상 주변이 금방 좁아 보일 수 있어요.',
  '겨울철에는 바람이 들어와서 조금 추워요.',
];
const FEMALE_ROOM_NEGATIVES = [
  '공용 공간 사용 시간이 겹치면 약간 불편해요.',
  '수납을 제대로 안 하면 바로 어수선해져요.',
  '샤워실이 몰리는 시간에는 대기가 생겨요.',
  '청소를 자주 안 하면 지저분함이 느껴져요.',
  '밤에는 생활 소음이 살짝 들릴 수 있어요.',
  '창문 쪽은 계절에 따라 조금 답답해요.',
];
const REVIEW_SCENES = [
  '방 분위기가 꽤 안정적이었어요.',
  '생각보다 조용해서 집중하기 좋았어요.',
  '생활 동선이 자연스러워서 편했어요.',
  '수납과 책상 공간이 적당하게 느껴졌어요.',
  '청결 상태가 괜찮아서 첫인상이 좋았어요.',
  '환기를 자주 하면 더 쾌적해졌어요.',
  '온수나 난방은 기대보다 무난했어요.',
  '햇빛이 들어오는 시간이 만족스러웠어요.',
  '공용 공간도 크게 답답하지 않았어요.',
  '전반적으로 적응하면 편한 구조였어요.',
  '생활 소음이 적절한 수준으로 느껴졌어요.',
];
const MALE_THEMES: RoomTheme[] = [
  {
    previewKeywords: ['햇빛', '조용함'],
    tags: [
      { label: '햇빛 잘 듦', tone: 'filled' },
      { label: '조용함', tone: 'light' },
    ],
    ratings: [5, 4, 4, 5, 4, 3, 4, 5],
    positives: ['창문이 커서 낮에 햇빛이 잘 들어와요.', '복도 끝쪽이라 생활할 때 조용한 편이에요.', '아침에 일어나기 편할 만큼 방이 밝아요.'],
    negatives: ['오후에는 햇빛이 강해서 커튼이 꼭 필요해요.', '주말에는 창가 쪽이 조금 더 더워질 수 있어요.', '가끔 바람이 세게 불면 소리가 조금 들려요.'],
    neutral: ['공간은 넉넉하지만 가구 배치는 익숙해지는 시간이 필요해요.', '전체적으로 깔끔한 편이지만 개인 정리에 따라 체감이 달라져요.'],
  },
  {
    previewKeywords: ['수납', '공간'],
    tags: [
      { label: '수납 넉넉', tone: 'filled' },
      { label: '정리 쉬움', tone: 'light' },
    ],
    ratings: [4, 4, 5, 4, 3, 4, 5, 4],
    positives: ['수납공간이 넉넉해서 짐 정리하기 편해요.', '책상 옆 공간이 잘 나와서 생활 동선이 깔끔해요.', '룸메이트랑 지내기에도 공간이 충분합니다.'],
    negatives: ['짐이 많으면 옷장 분리가 조금 아쉬울 수 있어요.', '수납이 넓은 대신 청소를 자주 해야 깔끔해요.', '서랍이 많지 않아 작은 물건은 따로 정리해야 해요.'],
    neutral: ['공간 활용은 괜찮지만 개인 취향에 따라 배치가 달라질 수 있어요.', '기본 구조는 무난해서 적응은 빠른 편이에요.'],
  },
  {
    previewKeywords: ['온수', '청결'],
    tags: [
      { label: '시설 깔끔', tone: 'filled' },
      { label: '온수 안정적', tone: 'light' },
    ],
    ratings: [4, 5, 4, 4, 5, 3, 4, 5],
    positives: ['온수가 잘 나와서 샤워할 때 편해요.', '청소 상태가 깔끔해서 첫인상이 좋았습니다.', '공용 시설도 전반적으로 관리가 잘 되어 있어요.'],
    negatives: ['샤워시간이 몰리면 대기 시간이 생길 수 있어요.', '세면대 주변은 사용 후 바로 정리하는 게 좋아요.', '공용 공간은 사람 많을 때 조금 번잡할 수 있어요.'],
    neutral: ['시설은 무난하게 잘 갖춰져 있어서 큰 불편은 없어요.', '관리 상태는 괜찮지만 생활 습관 차이가 체감에 영향을 줘요.'],
  },
  {
    previewKeywords: ['난방', '위치'],
    tags: [
      { label: '난방 좋음', tone: 'filled' },
      { label: '위치 편리', tone: 'light' },
    ],
    ratings: [5, 4, 4, 3, 5, 4, 4, 5],
    positives: ['난방이 잘 되어서 겨울에도 따뜻하게 지냈어요.', '위치가 편리해서 강의실까지 이동이 빠릅니다.', '통학 동선이 좋아서 아침 준비가 수월해요.'],
    negatives: ['복도 쪽으로 나가면 바람이 조금 차게 느껴져요.', '위치가 좋은 만큼 사람이 많이 오가는 편이에요.', '겨울철에는 건조해서 가습이 필요할 수 있어요.'],
    neutral: ['기본 컨디션은 안정적이라 계절 영향만 잘 챙기면 돼요.', '동선이 좋은 편이라 생활 루틴 만들기는 쉬워요.'],
  },
  {
    previewKeywords: ['벌레', '환기'],
    tags: [
      { label: '벌레 없음', tone: 'filled' },
      { label: '환기 중요', tone: 'light' },
    ],
    ratings: [4, 4, 3, 5, 4, 4, 5, 3],
    positives: ['벌레가 거의 없어서 안심하고 지냈어요.', '환기를 자주 하면 방 상태가 훨씬 상쾌해져요.', '전반적으로 관리가 잘 되어 있어요.'],
    negatives: ['환기를 자주 해주지 않으면 공기가 답답할 수 있어요.', '비 오는 날에는 습도가 조금 올라가는 편이에요.', '창문 방향에 따라 바람이 덜 들어올 수 있어요.'],
    neutral: ['쾌적함은 환기 습관에 따라 체감이 달라져요.', '기본 위생은 괜찮고 생활 관리가 중요해요.'],
  },
  {
    previewKeywords: ['공부', '조명'],
    tags: [
      { label: '공부하기 좋음', tone: 'filled' },
      { label: '조명 밝음', tone: 'light' },
    ],
    ratings: [4, 5, 4, 4, 5, 4, 3, 5],
    positives: ['책상 조명이 밝아서 공부하기 좋아요.', '콘센트 위치도 적당해서 노트북 쓰기 편합니다.', '와이파이도 잘 잡혀서 학습하기 수월해요.'],
    negatives: ['공부 시간대에 조용한 사람이 많아도 약간의 생활 소음은 있어요.', '조명이 밝은 편이라 밤에는 눈이 피로할 수 있어요.', '책상이 넓지만 정리 안 하면 금방 복잡해져요.'],
    neutral: ['공부 중심 생활에는 잘 맞는 무난한 방이에요.', '학습 환경은 좋지만 개인 취향에 따라 조명 체감은 달라요.'],
  },
];

const FEMALE_THEMES: RoomTheme[] = [
  {
    previewKeywords: ['청결', '정돈'],
    tags: [
      { label: '시설 깔끔', tone: 'filled' },
      { label: '정돈 잘 됨', tone: 'light' },
    ],
    ratings: [5, 4, 4, 5, 4, 3, 4, 5],
    positives: ['방이 깔끔하게 관리되어 있어요.', '정리된 느낌이 좋아서 첫인상이 좋았습니다.', '실내가 정돈되어 있어서 생활하기 편해요.'],
    negatives: ['공용 공간은 사용 시간대가 겹치면 조금 복잡해요.', '개인 물건이 많으면 금방 어수선해질 수 있어요.', '청결을 유지하려면 자주 정리해야 해요.'],
    neutral: ['기본 구조는 무난하고 익숙해지면 편해요.', '생활 습관에 따라 체감이 조금 달라져요.'],
  },
  {
    previewKeywords: ['온수', '샤워'],
    tags: [
      { label: '온수 안정적', tone: 'filled' },
      { label: '샤워 편함', tone: 'light' },
    ],
    ratings: [4, 5, 4, 4, 5, 3, 4, 5],
    positives: ['온수가 잘 나와서 샤워할 때 만족스러워요.', '샤워실 관리가 잘 되어 있는 편이에요.', '아침에도 크게 불편함 없이 사용할 수 있어요.'],
    negatives: ['샤워 인원이 몰리면 기다릴 수 있어요.', '물 사용 시간이 길어지면 조금 번잡해져요.', '세면대 주변은 사용 후 바로 정리해야 해요.'],
    neutral: ['시설은 전반적으로 무난해서 큰 불편은 없어요.', '사용 시간대에 따라 체감이 달라질 수 있어요.'],
  },
  {
    previewKeywords: ['수납', '공간'],
    tags: [
      { label: '수납 넉넉', tone: 'filled' },
      { label: '공간 활용 좋음', tone: 'light' },
    ],
    ratings: [4, 4, 5, 4, 3, 4, 5, 4],
    positives: ['수납공간이 넉넉해서 짐 정리하기 편해요.', '책상과 침대 동선이 깔끔한 편이에요.', '룸메이트랑 생활해도 답답하지 않아요.'],
    negatives: ['물건이 많아지면 바로 복잡해질 수 있어요.', '옷장 배치는 개인 취향에 따라 호불호가 있어요.', '정리 안 하면 공간이 금방 좁아 보여요.'],
    neutral: ['공간은 안정적인 편이라 적응이 쉬워요.', '배치만 익히면 꽤 편하게 사용할 수 있어요.'],
  },
  {
    previewKeywords: ['햇빛', '조용함'],
    tags: [
      { label: '햇빛 잘 듦', tone: 'filled' },
      { label: '조용함', tone: 'light' },
    ],
    ratings: [5, 4, 4, 5, 4, 3, 4, 5],
    positives: ['낮에 햇빛이 잘 들어와서 방이 밝아요.', '조용한 편이라 쉬기 좋아요.', '기분이 답답하지 않아서 만족스러워요.'],
    negatives: ['햇빛이 강한 시간에는 커튼이 꼭 필요해요.', '창문 쪽은 여름에 조금 더울 수 있어요.', '가끔 바람 소리가 조금 들려요.'],
    neutral: ['자연광은 좋지만 계절에 따라 체감이 달라요.', '조용한 편이라 생활하기엔 무난해요.'],
  },
  {
    previewKeywords: ['벌레', '환기'],
    tags: [
      { label: '벌레 없음', tone: 'filled' },
      { label: '환기 중요', tone: 'light' },
    ],
    ratings: [4, 4, 3, 5, 4, 4, 5, 3],
    positives: ['벌레가 거의 없어서 마음이 편해요.', '환기를 잘하면 쾌적하게 지낼 수 있어요.', '전체적으로 깔끔한 느낌이 있어요.'],
    negatives: ['환기를 안 하면 공기가 답답해질 수 있어요.', '습한 날에는 쾌적함이 조금 떨어져요.', '창문 방향에 따라 바람이 약할 수 있어요.'],
    neutral: ['기본 위생은 괜찮고 습관에 따라 체감이 달라져요.', '환기만 챙기면 무난하게 지낼 수 있어요.'],
  },
  {
    previewKeywords: ['공부', '조명'],
    tags: [
      { label: '공부하기 좋음', tone: 'filled' },
      { label: '조명 밝음', tone: 'light' },
    ],
    ratings: [4, 5, 4, 4, 5, 4, 3, 5],
    positives: ['책상 조명이 밝아서 공부하기 좋아요.', '콘센트 위치가 편해서 작업하기 쉬워요.', '와이파이가 잘 잡혀서 학업용으로 괜찮아요.'],
    negatives: ['밤에는 조명이 너무 밝게 느껴질 수 있어요.', '생활 소음이 아주 없지는 않아요.', '책상 주변 정리를 자주 해야 해요.'],
    neutral: ['공부 중심 생활엔 잘 맞는 편이에요.', '취향에 따라 조명 체감은 달라질 수 있어요.'],
  },
];

const DIRTY_THEME: RoomTheme = {
  previewKeywords: ['청결', '냄새'],
  tags: [
    { label: '청결 아쉬움', tone: 'filled' },
    { label: '냄새 있음', tone: 'light' },
  ],
  ratings: [1, 2, 1, 2, 3, 1, 2, 1],
  positives: [
    '창문을 열면 조금 나아지긴 해요.',
    '청소를 직접 하면 그나마 쓸 만해져요.',
  ],
  negatives: [
    '바닥에 먼지가 너무 많고 구석구석이 지저분해요.',
    '쓰레기 냄새가 남아 있어서 들어가자마자 힘들었어요.',
    '세면대 주변이 더러워서 손대기가 꺼려졌어요.',
    '침대 아래에 먼지와 머리카락이 많이 쌓여 있어요.',
    '청소 상태가 너무 별로라 처음 들어갈 때 당황했어요.',
    '환기를 해도 냄새가 쉽게 안 빠져요.',
  ],
  neutral: [
    '전체적으로 관리가 필요한 상태예요.',
    '개인 청소를 자주 해야 그나마 버틸 만해요.',
  ],
};

const ROOM_ROOM_NUMBERS = {
  male: [301, 302, 303, 304, 305, 306, 501, 502, 503, 504, 505, 506],
  female: [101, 102, 103, 104, 105, 106, 201, 202, 203, 204, 205, 206],
} as const;

type ReviewMood = 'ultra_clean' | 'clean' | 'mixed_positive' | 'mixed_negative' | 'dirty';

const ROOM_REVIEW_MOODS: Record<number, ReviewMood> = {
  101: 'clean',
  102: 'mixed_positive',
  103: 'dirty',
  104: 'clean',
  105: 'mixed_negative',
  106: 'mixed_positive',
  201: 'clean',
  202: 'mixed_positive',
  203: 'dirty',
  204: 'clean',
  205: 'dirty',
  206: 'mixed_negative',
  301: 'ultra_clean',
  302: 'mixed_positive',
  303: 'dirty',
  304: 'clean',
  305: 'mixed_negative',
  306: 'mixed_positive',
  501: 'clean',
  502: 'mixed_positive',
  503: 'mixed_negative',
  504: 'clean',
  505: 'dirty',
  506: 'mixed_positive',
};

const REVIEW_MOOD_TEXTS: Record<ReviewMood, { positives: string[]; negatives: string[]; neutrals: string[] }> = {
  ultra_clean: {
    positives: [
      '방이 정말 깨끗해서 들어올 때마다 기분이 좋아요.',
      '청결 상태가 매우 좋아서 안심하고 지낼 수 있어요.',
      '먼지가 거의 안 보여서 관리가 잘 느껴져요.',
      '냄새가 거의 없어서 오래 있어도 쾌적해요.',
      '정돈이 잘 되어 있어서 생활이 편안해요.',
      '샤워실과 세면대가 깔끔하게 유지돼요.',
      '전체적으로 매우 만족스러운 컨디션이에요.',
    ],
    negatives: [],
    neutrals: [],
  },
  clean: {
    positives: [
      '바닥이 항상 깔끔해서 들어올 때 기분이 좋아요.',
      '먼지가 거의 안 보여서 청소 스트레스가 적어요.',
      '샤워실과 세면대가 깨끗하게 유지돼요.',
      '냄새가 거의 없어서 오래 있어도 쾌적해요.',
      '침구 주변이 정리돼 있어 생활이 편해요.',
      '전체적으로 관리가 잘 되어 있어서 안심이 돼요.',
      '정돈된 느낌이 강해서 오래 지내도 편안해요.',
    ],
    negatives: [],
    neutrals: [
      '기본 상태가 좋아서 편안하게 지낼 수 있어요.',
      '평소에도 쾌적하게 생활하기 좋아요.',
    ],
  },
  mixed_positive: {
    positives: [
      '전체적으로 정돈된 느낌이 있어서 지내기 편해요.',
      '햇빛이 잘 들어와서 방이 밝게 느껴져요.',
      '수납과 책상 공간이 적당해서 정리하기 쉬워요.',
      '청소를 자주 하면 꽤 쾌적하게 유지돼요.',
      '룸메이트와 지내도 크게 답답하지 않아요.',
    ],
    negatives: [
      '가끔 먼지가 보여서 한 번씩 손이 가요.',
      '샤워실이 바쁠 때는 조금 번잡해요.',
      '환기를 늦게 하면 공기가 약간 무거워요.',
    ],
    neutrals: [
      '장점이 조금 더 강해서 무난하게 만족하는 편이에요.',
      '생활 루틴에 따라 체감이 달라질 수 있어요.',
    ],
  },
  mixed_negative: {
    positives: [
      '동선은 나쁘지 않아서 적응하면 살 만해요.',
      '책상 쪽은 생각보다 사용하기 편해요.',
      '햇빛이 드는 시간에는 조금 나아 보여요.',
      '기본 시설은 완전히 나쁘진 않아요.',
    ],
    negatives: [
      '먼지가 자주 보여서 신경이 많이 쓰여요.',
      '구석구석이 조금 지저분해서 청소가 필요해요.',
      '냄새가 남아 있을 때가 있어서 불편해요.',
      '공용 공간이 겹치는 시간엔 꽤 번잡해요.',
      '환기를 안 하면 답답함이 빨리 올라와요.',
    ],
    neutrals: [
      '좋고 아쉬운 점이 섞여 있어서 호불호가 있어요.',
      '컨디션은 관리 여부에 따라 달라져요.',
    ],
  },
  dirty: {
    positives: [
      '창가 쪽은 햇빛이 들어와서 그나마 괜찮아요.',
      '잠깐 머무는 시간에는 버틸 만해요.',
      '동선은 단순해서 이동은 편해요.',
    ],
    negatives: [
      '바닥 먼지가 많아서 들어오자마자 보여요.',
      '구석마다 지저분한 느낌이 남아 있어요.',
      '냄새가 남아 있어서 오래 있으면 불편해요.',
      '세면대 주변이 금방 지저분해져요.',
      '환기를 해도 답답함이 잘 안 빠져요.',
      '청소를 해도 금방 티가 나는 편이에요.',
    ],
    neutrals: [
      '관리 상태가 아쉬워서 만족도가 낮아요.',
      '개인 차원에서 감수해야 할 부분이 많아요.',
    ],
  },
};

function getRoomMood(roomNo: number): ReviewMood {
  return ROOM_REVIEW_MOODS[roomNo] ?? 'mixed_positive';
}

function getMoodTexts(roomNo: number) {
  return REVIEW_MOOD_TEXTS[getRoomMood(roomNo)];
}

function isDsmEmail(email: string): boolean {
  return email.trim().toLowerCase().endsWith('@dsm.hs.kr');
}

function getThemesForGender(gender: Gender) {
  return gender === 'male' ? MALE_THEMES : FEMALE_THEMES;
}

function getRoomTheme(gender: Gender, roomNo: number) {
  if (gender === 'male' && roomNo === 505) return DIRTY_THEME;
  if (gender === 'female' && roomNo === 205) return DIRTY_THEME;
  return getThemesForGender(gender)[getThemeIndex(roomNo)];
}

export function getRoomIntro(gender: Gender, index: number) {
  return (gender === 'male' ? MALE_ROOM_INTROS : FEMALE_ROOM_INTROS)[index % 12];
}

function getRoomRatingPattern(roomNo: number): number[] {
  const mood = getRoomMood(roomNo);
  if (mood === 'ultra_clean') return [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5];
  if (mood === 'clean') return [5, 5, 4, 5, 4, 5, 4, 5, 4, 5, 3, 4];
  if (mood === 'mixed_positive') return [4, 4, 5, 4, 3, 4, 5, 4, 4, 3, 5, 4];
  if (mood === 'mixed_negative') return [3, 2, 4, 3, 2, 3, 4, 2, 3, 1, 3, 2];
  return [1, 2, 2, 1, 3, 2, 1, 2, 1, 2, 3, 1];
}

export function getSeedReviewCount(index: number) {
  return ROOM_REVIEW_SEED_BASE + index * 2;
}

function getThemeIndex(roomNo: number) {
  return roomNo % MALE_THEMES.length;
}

function buildRoom(index: number, gender: Gender, roomNo: number): RoomDetail {
  const theme = getRoomTheme(gender, roomNo);
  const roomNumber = `${roomNo}호`;
  const capacity = 2 + ((roomNo + index) % 3);
  const rating = theme.ratings[index % theme.ratings.length];
  const positiveRate = 62 + (roomNo % 11);
  const extraTag = roomNo % 2 === 0 ? { label: '방음 무난', tone: 'light' as const } : { label: '생활 편안', tone: 'light' as const };

  return {
    id: `${gender}-room-${roomNo}`,
    name: `기숙사 ${roomNumber}`,
    roomNumber,
    gender,
    capacity,
    thumbnailUrl: ROOM_IMAGE,
    imageUrl: ROOM_IMAGE,
    imageUrls: [ROOM_IMAGE, ROOM_IMAGE, ROOM_IMAGE],
    tags: [...theme.tags, extraTag].slice(0, 3),
    rating,
    positiveRate,
    reviewCount: 0,
    previewKeywords: theme.previewKeywords,
  };
}

export function buildSeedRooms(): RoomDetail[] {
  const maleRoomNos = ROOM_ROOM_NUMBERS.male;
  const femaleRoomNos = ROOM_ROOM_NUMBERS.female;
  return [
    ...maleRoomNos.map((roomNo, index) => buildRoom(index, 'male', roomNo)),
    ...femaleRoomNos.map((roomNo, index) => buildRoom(index, 'female', roomNo)),
  ];
}

export function buildSeedReviews(roomId: string, count: number, roomIntro: string): StoredReview[] {
  const roomNo = Number(roomId.split('-').pop() ?? '0');
  const moodTexts = getMoodTexts(roomNo);
  const ratingPattern = getRoomRatingPattern(roomNo);
  const fallbackNeutral = moodTexts.neutrals[0] ?? '생활하기 괜찮아요.';
  const reviews: StoredReview[] = [];
  for (let index = 0; index < count; index += 1) {
    const rating = ratingPattern[index % ratingPattern.length];
    const createdAtOffset = index * 2 + (roomNo % 5);
    const helpfulBy = Array.from({ length: (index * 7 + roomNo) % 12 }, (_, helpfulIndex) => `seed-${roomId}-${index}-${helpfulIndex}`);
    const positives = moodTexts.positives[index % moodTexts.positives.length];
    const negatives = moodTexts.negatives.length > 0 ? moodTexts.negatives[index % moodTexts.negatives.length] : '';
    const neutral = moodTexts.neutrals.length > 0 ? moodTexts.neutrals[index % moodTexts.neutrals.length] : fallbackNeutral;
    const opener = REVIEW_OPENERS[index % REVIEW_OPENERS.length];
    const scene = REVIEW_SCENES[Math.floor(index / REVIEW_OPENERS.length) % REVIEW_SCENES.length];
    const introSentence = `${roomIntro} ${opener} ${scene}`;
    const positiveSentence = positives;
    const negativeSentence = negatives;
    const neutralSentence = neutral;
    reviews.push({
      id: `${roomId}-r${index + 1}`,
      roomId,
      authorName: SAMPLE_AUTHORS[index % SAMPLE_AUTHORS.length],
      authorAvatarUrl: null,
      rating,
      content:
        rating >= 4
          ? `${introSentence}. ${positiveSentence}${neutralSentence ? ` ${neutralSentence}` : ''}`
          : rating <= 2
            ? `${introSentence}. ${negativeSentence}${neutralSentence ? ` ${neutralSentence}` : ''}`
            : `${introSentence}. ${positiveSentence}${negativeSentence ? ` ${negativeSentence}` : ''}`,
      helpfulCount: helpfulBy.length,
      helpedByMe: false,
      createdAt: new Date(Date.UTC(2026, 4, 30) - createdAtOffset * 86_400_000).toISOString(),
      helpfulBy,
    });
  }
  return reviews;
}

function computePreviewKeywords(reviews: StoredReview[], fallbackTags: RoomTag[]): string[] {
  const scores = new Map<string, number>();
  for (const item of REVIEW_KEYWORDS) {
    let score = 0;
    for (const review of reviews) {
      const content = review.content.toLowerCase();
      if (item.terms.some((term) => content.includes(term.toLowerCase()))) {
        score += 1;
      }
    }
    scores.set(item.keyword, score);
  }

  const ranked = [...scores.entries()]
    .filter(([, score]) => score > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([keyword]) => keyword);

  if (ranked.length >= 2) return ranked.slice(0, 2);
  if (ranked.length === 1) return [ranked[0], fallbackTags[0]?.label ?? '리뷰'];
  return fallbackTags.slice(0, 2).map((tag) => tag.label);
}

function computeAiSentimentRates(reviews: StoredReview[]) {
  const total = reviews.length;
  if (total === 0) {
    return { positive: 0, neutral: 0, negative: 0 };
  }

  const positiveHints = ['좋', '만족', '괜찮', '편하', '넓', '조용', '깔끔', '쾌적', '안정', '무난', '편리', '밝', '깨끗', '적응', '수월'];
  const negativeHints = ['아쉽', '불편', '별로', '더럽', '지저분', '냄새', '벌레', '시끄', '좁', '답답', '힘들', '버겁', '대기', '고장', '문제'];

  let positiveCount = 0;
  let neutralCount = 0;
  let negativeCount = 0;

  for (const review of reviews) {
    const content = review.content;
    const positiveHits = positiveHints.filter((hint) => content.includes(hint)).length;
    const negativeHits = negativeHints.filter((hint) => content.includes(hint)).length;

    if (positiveHits > negativeHits) positiveCount += 1;
    else if (negativeHits > positiveHits) negativeCount += 1;
    else neutralCount += 1;
  }

  return {
    positive: Math.round((positiveCount / total) * 100),
    neutral: Math.round((neutralCount / total) * 100),
    negative: Math.max(0, 100 - Math.round((positiveCount / total) * 100) - Math.round((neutralCount / total) * 100)),
  };
}

function parseAiSentimentRates(rawText: string) {
  const parsed = {
    positiveRate: undefined as number | undefined,
    neutralRate: undefined as number | undefined,
    negativeRate: undefined as number | undefined,
  };

  for (const rawLine of rawText.split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;
    const [tag, ...rest] = line.split(':');
    const value = rest.join(':').trim();
    const parsedValue = Number(value);
    if (Number.isNaN(parsedValue)) continue;
    switch (tag.trim().toUpperCase()) {
      case 'POSITIVE':
        parsed.positiveRate = parsedValue;
        break;
      case 'NEUTRAL':
        parsed.neutralRate = parsedValue;
        break;
      case 'NEGATIVE':
        parsed.negativeRate = parsedValue;
        break;
    }
  }

  return parsed;
}

function sortReviews(list: StoredReview[], sort: ReviewSort): StoredReview[] {
  const copy = [...list];
  switch (sort) {
    case 'oldest':
      return copy.sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
    case 'popular':
      return copy.sort((a, b) => b.helpfulBy.length - a.helpfulBy.length);
    case 'recent':
    default:
      return copy.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }
}

function serializeReview(review: StoredReview, helpedByMe: boolean): Review {
  return {
    id: review.id,
    roomId: review.roomId,
    authorName: review.authorName,
    authorAvatarUrl: review.authorAvatarUrl,
    rating: review.rating,
    content: review.content,
    helpfulCount: review.helpfulBy.length,
    helpedByMe,
    createdAt: review.createdAt,
  };
}

function toSummary(room: RoomDetail): RoomSummary {
  const { imageUrls: _imageUrls, imageUrl: _imageUrl, reviewCount: _reviewCount, ...summary } = room;
  return summary;
}

function parseCookieHeader(cookieHeader?: string | null): Record<string, string> {
  if (!cookieHeader) return {};
  return cookieHeader.split(';').reduce<Record<string, string>>((acc, pair) => {
    const [rawKey, ...rest] = pair.trim().split('=');
    if (!rawKey) return acc;
    acc[rawKey] = decodeURIComponent(rest.join('=') ?? '');
    return acc;
  }, {});
}

async function initializeCollections() {
  const db = await getDb();
  const rooms = db.collection<RoomDetail>(ROOM_COLLECTION);
  const reviews = db.collection<StoredReview>(REVIEW_COLLECTION);
  const users = db.collection<StoredUserRecord & { email: string }>(USER_COLLECTION);
  const verifications = db.collection<VerificationRecord>(VERIFICATION_COLLECTION);

  await Promise.all([
    rooms.createIndex({ id: 1 }, { unique: true }),
    reviews.createIndex({ id: 1 }, { unique: true }),
    reviews.createIndex({ roomId: 1 }),
    users.createIndex({ email: 1 }, { unique: true }),
    verifications.createIndex({ email: 1 }, { unique: true }),
    verifications.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection(AI_ANALYSIS_CACHE_COLLECTION).createIndex({ cacheKey: 1 }, { unique: true }),
  ]);
  await db.collection(AI_ANALYSIS_CACHE_COLLECTION).deleteMany({});

  if (RESET_DB_ON_START) {
    await Promise.all([
      rooms.deleteMany({}),
      reviews.deleteMany({}),
      users.deleteMany({}),
      verifications.deleteMany({}),
    ]);
  }

  const roomCount = await rooms.countDocuments();
  const seedRooms = buildSeedRooms();
  if (roomCount === 0) {
    await rooms.insertMany(seedRooms);
  } else {
    await Promise.all(seedRooms.map((room) => rooms.updateOne({ id: room.id }, { $set: room }, { upsert: true })));
  }

  const allRooms = await rooms.find().toArray();
  if (RESET_DB_ON_START) {
    await reviews.deleteMany({});
  }
  const reviewCount = await reviews.countDocuments();
  if (allRooms.length > 0 && reviewCount === 0) {
    const seedReviews = allRooms.flatMap((room, index) => {
      return buildSeedReviews(room.id, getSeedReviewCount(index), getRoomIntro(room.gender, index));
    });
    await reviews.insertMany(seedReviews);
  }
  for (const room of allRooms) {
    await recomputeRoomStats(room.id, db);
  }
}

let readyPromise: Promise<void> | null = null;

async function ensureReady(): Promise<void> {
  if (!readyPromise) {
    readyPromise = initializeCollections().catch((error) => {
      readyPromise = null;
      throw error;
    });
  }
  return readyPromise;
}

function issueAuth(user: User): AuthResponse {
  return { token: issueJwt(user, 'access'), user };
}

function issueRefresh(user: User): string {
  return issueJwt(user, 'refresh');
}

function resolveRefreshToken(cookieHeader?: string | null): string | null {
  const cookies = parseCookieHeader(cookieHeader);
  return cookies[authCookieNames.refresh] ?? null;
}

function getEmailFromRequest(tokenHeader?: string | null, cookieHeader?: string | null): string | null {
  const cookies = parseCookieHeader(cookieHeader);
  const token = extractBearerToken(tokenHeader) ?? cookies[authCookieNames.access] ?? null;
  if (!token) return null;
  return verifyJwt(token, 'access')?.email ?? null;
}

function getRefreshEmail(cookieHeader?: string | null): string | null {
  const token = resolveRefreshToken(cookieHeader);
  if (!token) return null;
  return verifyJwt(token, 'refresh')?.email ?? null;
}

export async function recomputeRoomStats(roomId: string, db?: Db) {
  const database = db ?? (await getDb());
  const rooms = database.collection<RoomDetail>(ROOM_COLLECTION);
  const reviews = database.collection<StoredReview>(REVIEW_COLLECTION);
  const room = await rooms.findOne({ id: roomId });
  if (!room) return null;

  const reviewDocs = await reviews.find({ roomId }).toArray();
  const total = reviewDocs.length;
  const ratingSum = reviewDocs.reduce((sum, review) => sum + review.rating, 0);
  const averageRating = total ? ratingSum / total : 0;
  const positiveRate = total ? Math.round(((averageRating - 1) / 4) * 100) : 0;

  const nextRoom: Partial<RoomDetail> = {
    reviewCount: total,
    rating: total ? Math.round((ratingSum / total) * 10) / 10 : 0,
    positiveRate,
    previewKeywords: total ? computePreviewKeywords(reviewDocs, room.tags) : room.tags.slice(0, 2).map((tag) => tag.label),
  };

  await rooms.updateOne({ id: roomId }, { $set: nextRoom });
  return { ...room, ...nextRoom } as RoomDetail;
}

export const store = {
  async init() {
    await ensureReady();
  },

  async requestEmailCode(email: string) {
    await ensureReady();
    const normalized = email.trim().toLowerCase();
    if (!isDsmEmail(normalized)) {
      return { sent: false, ttl: EMAIL_TTL_SECONDS };
    }

    const db = await getDb();
    const verifications = db.collection<VerificationRecord>(VERIFICATION_COLLECTION);
    const code = `${Math.floor(100000 + Math.random() * 900000)}`;
    const record: VerificationRecord = {
      email: normalized,
      code,
      expiresAt: new Date(Date.now() + EMAIL_TTL_SECONDS * 1000),
      verified: false,
    };
    await verifications.updateOne(
      { email: normalized },
      { $set: record },
      { upsert: true },
    );
    const result = await sendVerificationCode(normalized, code);
    return { sent: result.sent, ttl: EMAIL_TTL_SECONDS };
  },

  async verifyEmailCode(email: string, code: string) {
    await ensureReady();
    const normalized = email.trim().toLowerCase();
    const db = await getDb();
    const verifications = db.collection<VerificationRecord>(VERIFICATION_COLLECTION);
    const record = await verifications.findOne({ email: normalized });
    if (!record || record.expiresAt.getTime() < Date.now() || record.code !== code.trim()) {
      return { verified: false };
    }

    await verifications.updateOne({ email: normalized }, { $set: { verified: true } });
    return { verified: true };
  },

  async signup(email: string, password: string, code: string): Promise<AuthResponse | ErrorResponse> {
    await ensureReady();
    const normalized = email.trim().toLowerCase();
    const db = await getDb();
    const verifications = db.collection<VerificationRecord>(VERIFICATION_COLLECTION);
    const users = db.collection<StoredUserRecord & { email: string }>(USER_COLLECTION);

    if (!isDsmEmail(normalized)) {
      return { error: { status: 400, code: 'INVALID_DOMAIN', message: 'DSM 계정으로만 가입할 수 있습니다.' } };
    }

    const verification = await verifications.findOne({ email: normalized });
    if (
      !verification ||
      verification.expiresAt.getTime() < Date.now() ||
      !verification.verified ||
      verification.code !== code.trim()
    ) {
      return { error: { status: 400, code: 'INVALID_CODE', message: '인증코드가 올바르지 않습니다.' } };
    }

    if (password.trim().length < 4) {
      return { error: { status: 400, code: 'INVALID_PASSWORD', message: '비밀번호를 확인해 주세요.' } };
    }

    const existing = await users.findOne({ email: normalized });
    if (existing) {
      return { error: { status: 409, code: 'ALREADY_EXISTS', message: '이미 가입된 계정입니다.' } };
    }

    const local = normalized.split('@')[0];
    const user: User = {
      id: `user-${local}`,
      email: normalized,
      name: local,
    };
    const { salt, hash } = hashPassword(password);
    await users.insertOne({ email: normalized, user, salt, passwordHash: hash });
    await verifications.deleteOne({ email: normalized });
    return issueAuth(user);
  },

  async login(email: string, password: string): Promise<AuthResponse | ErrorResponse> {
    await ensureReady();
    const normalized = email.trim().toLowerCase();
    const db = await getDb();
    const users = db.collection<StoredUserRecord & { email: string }>(USER_COLLECTION);

    if (!isDsmEmail(normalized)) {
      return { error: { status: 400, code: 'INVALID_DOMAIN', message: 'DSM 계정으로만 로그인할 수 있습니다.' } };
    }

    const record = await users.findOne({ email: normalized });
    if (!record || !verifyPassword(password, record.salt, record.passwordHash)) {
      return {
        error: { status: 401, code: 'INVALID_CREDENTIALS', message: '이메일 또는 비밀번호가 올바르지 않습니다.' },
      };
    }

    return issueAuth(record.user);
  },

  async getMe(tokenHeader?: string | null, cookieHeader?: string | null) {
    await ensureReady();
    const email = getEmailFromRequest(tokenHeader, cookieHeader);
    if (!email) return null;
    const db = await getDb();
    const users = db.collection<StoredUserRecord & { email: string }>(USER_COLLECTION);
    const record = await users.findOne({ email });
    return record?.user ?? null;
  },

  async getRooms(query: { gender?: Gender; q?: string; page?: number }): Promise<Paginated<RoomSummary>> {
    await ensureReady();
    const db = await getDb();
    const rooms = db.collection<RoomDetail>(ROOM_COLLECTION);
    const allRooms = await rooms.find().toArray();
    const page = Number.isFinite(query.page) && (query.page ?? 0) > 0 ? Math.floor(query.page as number) : 1;
    const search = query.q?.trim().toLowerCase() ?? '';
    const filtered = allRooms.filter((room) => {
      const genderMatch = !query.gender || room.gender === query.gender;
      const previewKeywordMatch = room.previewKeywords.some((keyword) => keyword.toLowerCase().includes(search));
      const tagMatch = room.tags.some((tag) => tag.label.toLowerCase().includes(search));
      const searchMatch =
        !search ||
        room.name.toLowerCase().includes(search) ||
        room.roomNumber.toLowerCase().includes(search) ||
        previewKeywordMatch ||
        tagMatch;
      return genderMatch && searchMatch;
    });

    const start = (page - 1) * PAGE_SIZE;
    const items = filtered.slice(start, start + PAGE_SIZE).map(toSummary);
    return {
      items,
      page,
      hasNext: start + PAGE_SIZE < filtered.length,
      total: filtered.length,
    };
  },

  async getRoom(roomId: string) {
    await ensureReady();
    const db = await getDb();
    const rooms = db.collection<RoomDetail>(ROOM_COLLECTION);
    return rooms.findOne({ id: roomId });
  },

  async getCompareRooms(roomId: string): Promise<RoomSummary[]> {
    await ensureReady();
    const db = await getDb();
    const rooms = db.collection<RoomDetail>(ROOM_COLLECTION);
    const room = await rooms.findOne({ id: roomId });
    if (!room) return [];
    const compare = await rooms.find({ gender: room.gender, id: { $ne: room.id } }).limit(4).toArray();
    return compare.map(toSummary);
  },

  async getReviews(
    roomId: string,
    sort: ReviewSort,
    tokenHeader?: string | null,
    cookieHeader?: string | null,
    keyword?: string,
  ): Promise<Paginated<Review>> {
    await ensureReady();
    const email = getEmailFromRequest(tokenHeader, cookieHeader);
    const db = await getDb();
    const reviews = db.collection<StoredReview>(REVIEW_COLLECTION);
    const docs = await reviews.find({ roomId }).toArray();
    const normalizedKeyword = keyword?.trim().toLowerCase() ?? '';
    const filtered = normalizedKeyword
      ? docs.filter((review) => review.content.toLowerCase().includes(normalizedKeyword))
      : docs;
    const sorted = sortReviews(filtered, sort);
    return {
      items: sorted.map((review) => serializeReview(review, email ? review.helpfulBy.includes(email) : false)),
      page: 1,
      hasNext: false,
      total: sorted.length,
    };
  },

  async createReview(
    roomId: string,
    input: CreateReviewInput,
    tokenHeader?: string | null,
    cookieHeader?: string | null,
  ): Promise<Review | ErrorResponse> {
    await ensureReady();
    const email = getEmailFromRequest(tokenHeader, cookieHeader);
    if (!email) {
      return { error: { status: 401, code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' } };
    }
    if (!input.rating || input.rating < 1 || input.rating > 5 || !input.content?.trim()) {
      return { error: { status: 400, code: 'INVALID_INPUT', message: '별점과 내용을 입력해 주세요.' } };
    }

    const db = await getDb();
    const rooms = db.collection<RoomDetail>(ROOM_COLLECTION);
    const users = db.collection<StoredUserRecord & { email: string }>(USER_COLLECTION);
    const reviews = db.collection<StoredReview>(REVIEW_COLLECTION);
    const room = await rooms.findOne({ id: roomId });
    if (!room) {
      return { error: { status: 404, code: 'NOT_FOUND', message: '방을 찾을 수 없습니다.' } };
    }

    const user = await users.findOne({ email });
    const review: StoredReview = {
      id: `${roomId}-r${(await reviews.countDocuments({ roomId })) + 1}-${Date.now()}`,
      roomId,
      authorName: user?.user.name ?? email.split('@')[0],
      authorAvatarUrl: null,
      rating: input.rating,
      content: input.content.trim(),
      helpfulCount: 0,
      helpedByMe: false,
      createdAt: new Date().toISOString(),
      helpfulBy: [],
    };

    await reviews.insertOne(review);
    await recomputeRoomStats(roomId, db);
    return serializeReview(review, false);
  },

  async toggleHelpful(
    reviewId: string,
    tokenHeader?: string | null,
    cookieHeader?: string | null,
  ): Promise<{ helpfulCount: number; helpedByMe: boolean } | ErrorResponse> {
    await ensureReady();
    const email = getEmailFromRequest(tokenHeader, cookieHeader);
    if (!email) {
      return { error: { status: 401, code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' } };
    }

    const db = await getDb();
    const reviews = db.collection<StoredReview>(REVIEW_COLLECTION);
    const review = await reviews.findOne({ id: reviewId });
    if (!review) {
      return { error: { status: 404, code: 'NOT_FOUND', message: '리뷰를 찾을 수 없습니다.' } };
    }

    const nextHelpfulBy = review.helpfulBy.includes(email)
      ? review.helpfulBy.filter((item) => item !== email)
      : [...review.helpfulBy, email];

    await reviews.updateOne(
      { id: reviewId },
      { $set: { helpfulBy: nextHelpfulBy, helpfulCount: nextHelpfulBy.length } },
    );

    return {
      helpfulCount: nextHelpfulBy.length,
      helpedByMe: nextHelpfulBy.includes(email),
    };
  },

  async refreshAuth(cookieHeader?: string | null): Promise<AuthResponse | ErrorResponse> {
    await ensureReady();
    const email = getRefreshEmail(cookieHeader);
    if (!email) {
      return { error: { status: 401, code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' } };
    }
    const db = await getDb();
    const users = db.collection<StoredUserRecord & { email: string }>(USER_COLLECTION);
    const record = await users.findOne({ email });
    if (!record) {
      return { error: { status: 401, code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' } };
    }
    return issueAuth(record.user);
  },

  issueRefresh,
};
