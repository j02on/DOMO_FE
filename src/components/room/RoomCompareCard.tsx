import { memo } from 'react';
import styled from '@emotion/styled';
import { useNavigate } from 'react-router-dom';
import type { RoomSummary } from '@/types';
import { Tag, TagList } from '../common/Tag';
import { StarRating } from '../review/StarRating';
import { ROUTES } from '@/constants';

const Card = styled.article`
  cursor: pointer;
  &:hover .thumb {
    box-shadow: ${({ theme }) => theme.shadow.md};
  }
`;

const Thumb = styled.div`
  aspect-ratio: 4 / 3;
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.color.cardImg};
  overflow: hidden;
  transition: box-shadow 0.15s ease;
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const Title = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  flex-wrap: wrap;
`;

const KeywordRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
`;

const Name = styled.h4`
  font-size: ${({ theme }) => theme.font.size.base};
  font-weight: ${({ theme }) => theme.font.weight.bold};
`;

const Stats = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 8px;
  font-weight: ${({ theme }) => theme.font.weight.bold};
`;

const Stat = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: ${({ theme }) => theme.font.size.base};
`;

function ThumbsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="#1753B0" aria-hidden>
      <path d="M2 10h4v11H2V10Zm6 0 4.5-7.5c.7-1.1 2.5-.6 2.5.7V8h5.2c1.3 0 2.2 1.2 1.9 2.4l-1.8 8c-.2 1-1.1 1.6-2 1.6H8V10Z" />
    </svg>
  );
}

function CompareCardBase({ room }: { room: RoomSummary }) {
  const navigate = useNavigate();
  return (
    <Card onClick={() => navigate(ROUTES.room(room.id))}>
      <Thumb className="thumb">
        {room.thumbnailUrl && <img src={room.thumbnailUrl} alt={room.name} loading="lazy" />}
      </Thumb>
      <Title>
        <Name>{room.name}</Name>
        <TagList>
          {room.tags.slice(0, 2).map((t) => (
            <Tag key={t.label} {...t} />
          ))}
        </TagList>
      </Title>
      {room.previewKeywords.length > 0 && (
        <KeywordRow>
          {room.previewKeywords.slice(0, 5).map((keyword) => (
            <Tag key={keyword} label={keyword} tone="light" />
          ))}
        </KeywordRow>
      )}
      <Stats>
        <Stat>
          <StarRating value={room.rating} size={18} />
          {room.rating.toFixed(1)}
        </Stat>
        <Stat>
          <ThumbsIcon />
          {room.positiveRate}%
        </Stat>
      </Stats>
    </Card>
  );
}

export const RoomCompareCard = memo(CompareCardBase);
