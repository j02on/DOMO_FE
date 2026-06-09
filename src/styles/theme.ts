/**
 * DOMO 디자인 토큰 — DOMO_DESIGN.pdf 에서 실측 추출한 값 기준.
 * emotion ThemeProvider 로 주입되어 styled 컴포넌트에서 props.theme 로 접근.
 */
export const theme = {
  color: {
    // Primary (버튼/로고/별) — 골든 옐로우
    primary: '#FFC83B',
    primaryHover: '#FBB615',
    primaryActive: '#F0A800',
    primarySoft: '#FFF0CA', // 보조 버튼/연한 태그 배경
    primarySofter: '#FFF8E6',
    accentBg: '#FFD772', // 스플래시/Hero 배경

    // 로고 plus 아이콘 (라임 그린)
    logoGreen: '#9BD35A',

    // 감정/평점 시각화
    positive: '#3377DE', // 긍정 바 (블루)
    negative: '#FF4848', // 부정 바 (레드)
    histogram: '#66ADFF', // 별점 히스토그램 강조
    histogramSoft: '#D6E8FF', // 별점 히스토그램 일반
    prosHeading: '#1753B0', // 장점 헤딩
    consHeading: '#FF4848', // 단점 헤딩
    star: '#FFC83B', // 별점 골드
    thumb: '#1753B0', // 도움돼요 thumbs

    // 중립(그레이) 스케일
    text: '#1A1A1A',
    textSub: '#6B6B6B',
    textMuted: '#9A9A9A',
    placeholder: '#B5B5B5',
    border: '#ECECEC',
    borderStrong: '#DDDDDD',
    inputBg: '#F4F4F4',
    cardImg: '#D7D3C6', // 이미지 placeholder
    surface: '#FFFFFF',
    surfaceAlt: '#F8F8F8',
    overlay: 'rgba(0,0,0,0.45)',

    // 상태
    danger: '#FF4848',
    success: '#34C759',
    white: '#FFFFFF',
    black: '#000000',
  },

  radius: {
    sm: '8px',
    md: '12px',
    lg: '16px',
    xl: '20px',
    pill: '999px',
  },

  space: (n: number) => `${n * 4}px`,

  font: {
    family:
      "'Pretendard', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif",
    size: {
      xs: '12px',
      sm: '13px',
      md: '14px',
      base: '15px',
      lg: '17px',
      xl: '20px',
      '2xl': '24px',
      '3xl': '32px',
      '4xl': '40px',
    },
    weight: {
      regular: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
      extrabold: 800,
    },
  },

  shadow: {
    sm: '0 1px 2px rgba(0,0,0,0.06)',
    md: '0 4px 16px rgba(0,0,0,0.08)',
    lg: '0 8px 28px rgba(0,0,0,0.12)',
  },

  // 반응형 브레이크포인트
  breakpoint: {
    mobile: '600px',
    tablet: '900px',
    desktop: '1200px',
  },

  zIndex: {
    header: 100,
    dropdown: 200,
    overlay: 900,
    modal: 1000,
    toast: 1100,
  },

  layout: {
    headerHeight: '64px',
    maxWidth: '1280px',
    sidebarWidth: '260px',
  },
} as const;

export type AppTheme = typeof theme;

// 반응형 media helper — `${media.mobile} { ... }`
export const media = {
  mobile: `@media (max-width: ${theme.breakpoint.mobile})`,
  tablet: `@media (max-width: ${theme.breakpoint.tablet})`,
  desktop: `@media (max-width: ${theme.breakpoint.desktop})`,
  above: (px: number) => `@media (min-width: ${px}px)`,
};
