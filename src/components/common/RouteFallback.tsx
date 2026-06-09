import styled from '@emotion/styled';
import { Spinner } from './Spinner';

const Wrap = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 50vh;
`;

/** lazy 라우트 로딩 중 Suspense fallback */
export function RouteFallback() {
  return (
    <Wrap>
      <Spinner />
    </Wrap>
  );
}
