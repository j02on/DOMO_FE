import { memo } from 'react';
import styled from '@emotion/styled';
import { useNavigate } from 'react-router-dom';
import type { RoomSummary } from '@/types';
import { Tag, TagList } from '../common/Tag';
import { ROUTES } from '@/constants';

const Card = styled.article`
  cursor: pointer;
  &:hover img,
  &:hover .thumb {
    transform: translateY(-2px);
    box-shadow: ${({ theme }) => theme.shadow.md};
  }
`;

const Thumb = styled.div`
  aspect-ratio: 4 / 3;
  border-radius: ${({ theme }) => theme.radius.lg};
  background: ${({ theme }) => theme.color.cardImg};
  overflow: hidden;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const Meta = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
  flex-wrap: wrap;
`;

const KeywordRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
`;

const Name = styled.h3`
  font-size: ${({ theme }) => theme.font.size.lg};
  font-weight: ${({ theme }) => theme.font.weight.bold};
`;

function RoomCardBase({ room }: { room: RoomSummary }) {
  const navigate = useNavigate();
  return (
    <Card onClick={() => navigate(ROUTES.room(room.id))}>
      <Thumb className="thumb">
        {room.thumbnailUrl && (
          <img src={room.thumbnailUrl} alt={room.name} loading="lazy" decoding="async" />
        )}
      </Thumb>
      <Meta>
        <Name>{room.name}</Name>
        <TagList>
          {room.tags.map((t) => (
            <Tag key={t.label} {...t} />
          ))}
        </TagList>
      </Meta>
      {room.previewKeywords.length > 0 && (
        <KeywordRow>
          {room.previewKeywords.slice(0, 5).map((keyword) => (
            <Tag key={keyword} label={keyword} tone="light" />
          ))}
        </KeywordRow>
      )}
    </Card>
  );
}

export const RoomCard = memo(RoomCardBase);
