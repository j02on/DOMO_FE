import { useQuery } from '@tanstack/react-query';
import { roomApi, type RoomQuery } from '@/api/roomApi';

export const roomKeys = {
  all: ['rooms'] as const,
  list: (query: RoomQuery) => ['rooms', 'list', query] as const,
  detail: (id: string) => ['rooms', 'detail', id] as const,
  compare: (id: string) => ['rooms', 'compare', id] as const,
};

export function useRooms(query: RoomQuery) {
  return useQuery({
    queryKey: roomKeys.list(query),
    queryFn: () => roomApi.getRooms(query),
    placeholderData: (prev) => prev, // 필터 전환 시 이전 결과 유지(깜빡임 방지)
  });
}

export function useRoom(id: string | undefined) {
  return useQuery({
    queryKey: roomKeys.detail(id ?? ''),
    queryFn: () => roomApi.getRoom(id as string),
    enabled: !!id,
  });
}

export function useCompareRooms(id: string | undefined) {
  return useQuery({
    queryKey: roomKeys.compare(id ?? ''),
    queryFn: () => roomApi.getCompareRooms(id as string),
    enabled: !!id,
  });
}
