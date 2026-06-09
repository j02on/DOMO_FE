# DOMO (AI 기숙사 리뷰 요약기) — Frontend

기숙사 방 리뷰를 **Claude AI**가 자동으로 분석·요약해 빠르게 비교·판단하도록 돕는 웹 서비스입니다.
(`DOMO_DESIGN.pdf` 디자인 / `DOMO_README.pdf` 기획·스택 기준 구현)

## 기술 스택

| 영역 | 스택 |
|---|---|
| Frontend | React 18 · TypeScript · emotion · @tanstack/react-query · recharts · react-router-dom |
| 빌드 | Vite |
| 데이터(mock) | MSW |
| AI | Anthropic Claude API (`@anthropic-ai/sdk`) — Express 프록시 경유 |
| HTTP | axios |

## 빠른 시작

```bash
npm install
cp .env.example .env        # ANTHROPIC_API_KEY 입력
npm run dev                 # 웹(5173) + AI 프록시(8787) 동시 실행
```

- 웹만: `npm run dev:web`
- AI 프록시만: `npm run server`
- 프로덕션 빌드: `npm run build` → `npm run preview`
- 타입체크: `npm run typecheck`

## 환경 변수 (`.env`)

| 키 | 설명 |
|---|---|
| `ANTHROPIC_API_KEY` | **서버 전용** Claude API Key. 브라우저에 노출되지 않습니다. |
| `CLAUDE_MODEL` | 사용 모델 (기본 `claude-opus-4-8`, 비용 절감 시 `claude-sonnet-4-6`) |
| `SERVER_PORT` | AI 프록시 포트 (기본 8787) |
| `VITE_ENABLE_MSW` | `true` 면 방/리뷰 데이터를 MSW mock 으로 제공 |
| `VITE_API_BASE_URL` | API base URL (Vite proxy 사용 시 공란) |

## 아키텍처

```
브라우저(React)
 ├─ /api/rooms, /api/reviews, /api/auth …  →  MSW mock (개발) / 실 백엔드(추후)
 └─ /api/ai/*  →  Vite proxy  →  Express(server/)  →  Claude API (SSE 스트리밍)
                                  └ ANTHROPIC_API_KEY 는 여기서만 사용
```

- **AI 호출 계층 분리**: `server/anthropic.ts`(Claude SDK 래퍼) ↔ `src/api/ai/*`(FE 서비스) ↔ `useAiAnalysis`(hook).
- **스트리밍 우선**: 긍정비율·별점분포·장단점·키워드를 한 번의 Claude 스트림으로 라인 단위 수신하여 점진적으로 렌더링.
- **예외 처리**: 429(Rate Limit)·5xx·네트워크 → 지수 백오프 재시도(`aiClient`/SDK), `AbortController` 취소, 실패 시 에러 UI + 재시도.

## 폴더 구조

```
server/                 # Express AI 프록시 (Claude SDK 계층)
src/
  components/  common · layout · room · review · ai
  pages/       Landing · Login · Signup · RoomList · RoomDetail · ReviewWrite · NotFound
  api/         client · authApi · roomApi · reviewApi · ai/(aiClient·aiApi)
  hooks/       useRooms · useReviews · useAiAnalysis · useDebounce · useRecentSearch
  store/       AuthContext · RequireAuth
  styles/      theme(디자인 토큰) · global
  mocks/       MSW 핸들러 + 테스트 데이터
  types/       도메인 타입(단일 소스)
```

## 화면

랜딩 → 스플래시 → 회원가입/로그인(DSM 이메일 인증) → 방 리스트(필터·검색·최근검색) →
방 상세(AI 감정/별점 차트·장단점 3줄 요약·키워드 추출·호실 비교·리뷰·도움돼요) → 리뷰 작성.

## 성능 최적화

- 라우트 단위 코드 스플리팅(lazy) + recharts/react-vendor 청크 분리
- 카드/리뷰 `React.memo`, 검색 debounce, 이미지 `loading="lazy"`
- react-query 캐싱·`placeholderData`로 필터 전환 깜빡임 방지
- 정렬 변경 시 AI 재호출 억제(리뷰 내용 불변 → roomId·개수 시그니처 기준)
