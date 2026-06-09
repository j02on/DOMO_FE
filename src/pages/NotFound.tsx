import { useNavigate } from 'react-router-dom';
import { StateView } from '@/components/common/StateView';

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <StateView
      icon="🧭"
      title="페이지를 찾을 수 없어요"
      description="요청하신 페이지가 존재하지 않거나 이동되었어요."
      actionLabel="홈으로 가기"
      onAction={() => navigate('/')}
    />
  );
}
