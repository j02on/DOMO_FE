import styled from '@emotion/styled';
import type { ReactNode } from 'react';
import { Button } from './Button';

const Wrap = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 64px 24px;
  text-align: center;
  color: ${({ theme }) => theme.color.textSub};
`;

const IconBubble = styled.div`
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: ${({ theme }) => theme.color.primarySofter};
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
`;

const Title = styled.p`
  font-size: ${({ theme }) => theme.font.size.lg};
  font-weight: ${({ theme }) => theme.font.weight.semibold};
  color: ${({ theme }) => theme.color.text};
`;

const Desc = styled.p`
  font-size: ${({ theme }) => theme.font.size.sm};
  color: ${({ theme }) => theme.color.textMuted};
  max-width: 320px;
`;

interface StateViewProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** 빈 상태/에러 상태 공통 뷰 — 디자인 시스템(옐로우 톤)과 일관 */
export function StateView({ icon, title, description, actionLabel, onAction }: StateViewProps) {
  return (
    <Wrap>
      <IconBubble>{icon ?? '🔍'}</IconBubble>
      <Title>{title}</Title>
      {description && <Desc>{description}</Desc>}
      {actionLabel && onAction && (
        <Button variant="secondary" size="md" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </Wrap>
  );
}

export function EmptyState(props: Omit<StateViewProps, 'icon'> & { icon?: ReactNode }) {
  return <StateView icon={props.icon ?? '🗒️'} {...props} />;
}

export function ErrorState({
  title = '문제가 발생했어요',
  description = '잠시 후 다시 시도해 주세요.',
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <StateView
      icon="⚠️"
      title={title}
      description={description}
      actionLabel={onRetry ? '다시 시도' : undefined}
      onAction={onRetry}
    />
  );
}
