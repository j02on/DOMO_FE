import { getToken } from '../client';

export interface StreamHandlers {
  onToken: (text: string) => void;
  onDone?: () => void;
  onError?: (error: Error) => void;
  signal?: AbortSignal;
}

export class AiStreamError extends Error {
  status: number;
  retryable: boolean;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'AiStreamError';
    this.status = status;
    // 429(Rate Limit) / 5xx / 네트워크는 재시도 가능
    this.retryable = status === 429 || status >= 500 || status === 0;
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * SSE 스타일 텍스트 스트림을 읽어 onToken 으로 전달.
 * 서버는 `data: <chunk>\n\n` 형식으로 텍스트 델타를 전송, `data: [DONE]` 로 종료.
 * 429/5xx/네트워크 오류는 지수 백오프로 최대 maxRetries 회 재시도.
 */
export async function streamPost(
  url: string,
  body: unknown,
  handlers: StreamHandlers,
  maxRetries = 2,
): Promise<void> {
  let attempt = 0;

  while (true) {
    try {
      const token = getToken();
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(body),
        signal: handlers.signal,
      });

      if (!res.ok || !res.body) {
        throw new AiStreamError(`AI 요청 실패 (${res.status})`, res.status);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        // SSE 이벤트 단위(\n\n) 분리
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';
        for (const evt of events) {
          const line = evt.trim();
          if (!line.startsWith('data:')) continue;
          const data = line.slice(5).trim();
          if (data === '[DONE]') {
            handlers.onDone?.();
            return;
          }
          if (data) {
            try {
              // 토큰은 JSON 문자열로 인코딩되어 개행/특수문자 보존
              handlers.onToken(JSON.parse(data) as string);
            } catch {
              handlers.onToken(data);
            }
          }
        }
      }
      handlers.onDone?.();
      return;
    } catch (err) {
      // 사용자 취소는 재시도하지 않음
      if (handlers.signal?.aborted || (err as Error).name === 'AbortError') {
        return;
      }
      const streamErr =
        err instanceof AiStreamError ? err : new AiStreamError('네트워크 오류가 발생했습니다.', 0);

      if (streamErr.retryable && attempt < maxRetries) {
        attempt += 1;
        await sleep(500 * 2 ** (attempt - 1)); // 500ms, 1000ms ...
        continue;
      }
      handlers.onError?.(streamErr);
      return;
    }
  }
}
