import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import styled from '@emotion/styled';
import { css } from '@emotion/react';

type ToastTone = 'info' | 'success' | 'error';
interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  show: (message: string, tone?: ToastTone) => void;
  success: (message: string) => void;
  error: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const Container = styled.div`
  position: fixed;
  left: 50%;
  bottom: 32px;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  gap: 8px;
  z-index: ${({ theme }) => theme.zIndex.toast};
  pointer-events: none;
`;

const Item = styled.div<{ $tone: ToastTone }>`
  pointer-events: auto;
  min-width: 220px;
  max-width: 90vw;
  padding: 12px 18px;
  border-radius: ${({ theme }) => theme.radius.md};
  color: ${({ theme }) => theme.color.white};
  font-size: ${({ theme }) => theme.font.size.sm};
  font-weight: ${({ theme }) => theme.font.weight.medium};
  box-shadow: ${({ theme }) => theme.shadow.lg};
  animation: toast-in 0.2s ease;

  ${({ $tone, theme }) =>
    $tone === 'error'
      ? css`
          background: ${theme.color.danger};
        `
      : $tone === 'success'
        ? css`
            background: ${theme.color.success};
          `
        : css`
            background: #333;
          `}

  @keyframes toast-in {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
  }
`;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const idRef = useRef(0);

  const show = useCallback((message: string, tone: ToastTone = 'info') => {
    const id = ++idRef.current;
    setItems((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      show,
      success: (m) => show(m, 'success'),
      error: (m) => show(m, 'error'),
    }),
    [show],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <Container>
        {items.map((t) => (
          <Item key={t.id} $tone={t.tone}>
            {t.message}
          </Item>
        ))}
      </Container>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
