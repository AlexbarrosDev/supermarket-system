import { api, emptyOnNotFound } from './client';
import type {
  SaleSummaryDTO,
  SaleDetailsDTO,
  SaleCreateDTO,
  SaleStatusUpdateDTO,
} from '../models';

const BASE = '/sales';

export const saleApi = {
  findAll: (signal?: AbortSignal) => emptyOnNotFound(
    api.get<SaleSummaryDTO[]>(BASE, { signal }).then((r) => r.data),
  ) as Promise<SaleSummaryDTO[]>,

  findById: (id: number, signal?: AbortSignal) =>
    api.get<SaleDetailsDTO>(`${BASE}/${id}`, { signal }).then((r) => r.data),

  create: (dto: SaleCreateDTO) =>
    api.post<SaleDetailsDTO>(BASE, dto).then((r) => r.data),

  updateStatus: (id: number, dto: SaleStatusUpdateDTO) =>
    api.patch<SaleDetailsDTO>(`${BASE}/${id}/status`, dto).then((r) => r.data),

  remove: (id: number) => api.delete(`${BASE}/${id}`),
};
