import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

// AI 엔드포인트(/api/ai/*)는 핸들러에 없으므로 bypass → Vite proxy 통해 Express 서버로 전달.
export const worker = setupWorker(...handlers);
