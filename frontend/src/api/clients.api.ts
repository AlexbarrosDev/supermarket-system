import { api, emptyOnNotFound } from './client';
import type { ClientSummaryDTO, ClientDetailsDTO, ClientCreateDTO, ClientUpdateDTO, ClientStatusUpdateDTO } from '../models';

const BASE = '/clients';

export const clientApi = {
  findAll: (signal?: AbortSignal) => emptyOnNotFound(
    api.get<ClientSummaryDTO[]>(BASE, { signal }).then((r) => r.data),
  ) as Promise<ClientSummaryDTO[]>,

  findById: (id: number, signal?: AbortSignal) =>
    api.get<ClientDetailsDTO>(`${BASE}/${id}`, { signal }).then((r) => r.data),

  create: (dto: ClientCreateDTO) =>
    api.post<ClientDetailsDTO>(BASE, dto).then((r) => r.data),

  update: (id: number, dto: ClientUpdateDTO) =>
    api.put<ClientDetailsDTO>(`${BASE}/${id}`, dto).then((r) => r.data),

  updateStatus: (id: number, dto: ClientStatusUpdateDTO) =>
    api.patch<ClientDetailsDTO>(`${BASE}/${id}/status`, dto).then((r) => r.data),

  remove: (id: number) => api.delete(`${BASE}/${id}`).then(() => undefined),
};
