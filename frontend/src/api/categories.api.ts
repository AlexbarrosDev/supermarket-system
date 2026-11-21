import { api, emptyOnNotFound } from './client';
import type { CategoryDetailsDTO, CategoryCreateDTO, CategoryUpdateDTO } from '../models';

const BASE = '/categories';

export const categoryApi = {
  findAll: (signal?: AbortSignal) => emptyOnNotFound(
    api.get<CategoryDetailsDTO[]>(BASE, { signal }).then((r) => r.data),
  ) as Promise<CategoryDetailsDTO[]>,

  findById: (id: number, signal?: AbortSignal) =>
    api.get<CategoryDetailsDTO>(`${BASE}/${id}`, { signal }).then((r) => r.data),

  create: (dto: CategoryCreateDTO) =>
    api.post<CategoryDetailsDTO>(BASE, dto).then((r) => r.data),

  update: (id: number, dto: CategoryUpdateDTO) =>
    api.put<CategoryDetailsDTO>(`${BASE}/${id}`, dto).then((r) => r.data),

  remove: (id: number) => api.delete(`${BASE}/${id}`),
};
