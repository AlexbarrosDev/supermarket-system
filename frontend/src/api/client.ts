import axios, { AxiosError, isAxiosError } from 'axios';
import type { StandardApiError, ValidationApiError } from '../models';
import { clearStoredSession, getValidToken } from '../utils/auth';

type ApiErrorBody = StandardApiError | ValidationApiError;

export class ApiError extends Error {
  readonly status?: number;
  readonly fields: Record<string, string>;
  override readonly cause?: unknown;

  constructor(
    message: string,
    status?: number,
    fields: Record<string, string> = {},
    cause?: unknown,
  ) {
    super(message, { cause });
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
    this.cause = cause;
  }
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15_000,
});

api.interceptors.request.use((config) => {
  const token = getValidToken();
  if (token && !config.url?.endsWith('/auth/login')) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (!isAxiosError<ApiErrorBody>(error)) {
      return Promise.reject(new ApiError('Erro inesperado.', undefined, {}, error));
    }

    if (axios.isCancel(error)) return Promise.reject(error);

    const status = error.response?.status;
    const data = error.response?.data;
    const fields = data && 'fields' in data && data.fields ? data.fields : {};
    let message = data && 'message' in data ? data.message : undefined;

    if (!message && Object.keys(fields).length > 0) {
      message = Object.values(fields).join('; ');
    }
    if (!message && data?.error) message = data.error;
    if (!error.response) message = 'Não foi possível conectar ao servidor.';
    if (status === 401) message = 'Sua sessão expirou. Entre novamente.';
    if (status === 403) message = 'Você não tem permissão para realizar esta operação.';
    if (!message) message = 'O servidor não conseguiu concluir a operação.';

    if (status === 401) clearStoredSession();

    return Promise.reject(new ApiError(message, status, fields, error));
  },
);

export async function emptyOnNotFound<T>(request: Promise<T>): Promise<T | []> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return [];
    throw error;
  }
}

export function isRequestCanceled(error: unknown): error is AxiosError {
  return axios.isCancel(error);
}
