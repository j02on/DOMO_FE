import '@emotion/react';
import type { AppTheme } from './theme';

declare module '@emotion/react' {
  // emotion 의 Theme 을 우리 AppTheme 으로 확장 → props.theme 완전 타입 추론
  export interface Theme extends AppTheme {}
}
