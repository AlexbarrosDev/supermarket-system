import { api, emptyOnNotFound } from './client';
import type { GroupDetailsDTO, GroupCreateDTO, GroupUpdateDTO } from '../models';

const BASE = '/groups';

export const groupApi = {
  findAll: (signal?: AbortSignal) => emptyOnNotFound(
    api.get<GroupDetailsDTO[]>(BASE, { signal }).then((r) => r.data),
  ) as Promise<GroupDetailsDTO[]>,

  findById: (id: number, signal?: AbortSignal) =>
    api.get<GroupDetailsDTO>(`${BASE}/${id}`, { signal }).then((r) => r.data),

  create: (dto: GroupCreateDTO) =>
    api.post<GroupDetailsDTO>(BASE, dto).then((r) => r.data),

  update: (id: number, dto: GroupUpdateDTO) =>
    api.put<GroupDetailsDTO>(`${BASE}/${id}`, dto).then((r) => r.data),

  remove: (id: number) => api.delete(`${BASE}/${id}`),
};
