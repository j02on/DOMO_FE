import { apiClient } from './client';
import type { Gender, Paginated, RoomDetail, RoomSummary } from '@/types';

export interface RoomQuery {
  gender?: Gender;
  q?: string;
  page?: number;
}

export const roomApi = {
  getRooms: (query: RoomQuery = {}) => {
    const params: Record<string, string> = {};
    if (query.gender) params.gender = query.gender;
    if (query.q) params.q = query.q;
    if (query.page) params.page = String(query.page);
    return apiClient.get<Paginated<RoomSummary>>('/api/rooms', { params }).then((r) => r.data);
  },

  getRoom: (id: string) => apiClient.get<RoomDetail>(`/api/rooms/${id}`).then((r) => r.data),

  getCompareRooms: (id: string) =>
    apiClient.get<RoomSummary[]>(`/api/rooms/${id}/compare`).then((r) => r.data),
};
