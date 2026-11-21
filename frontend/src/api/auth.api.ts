import type { AuthenticateDTO, TokenDTO } from '../models';
import { ApiError, api } from './client';

export const authApi = {
  login: (credentials: AuthenticateDTO) =>
    api.post<TokenDTO>('/auth/login', credentials)
      .then((response) => response.data)
      .catch((error: unknown) => {
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          throw new ApiError('Login ou senha inválidos.', error.status, error.fields, error);
        }
        if (error instanceof ApiError && error.status === 500) {
          throw new ApiError('Não foi possível autenticar. Verifique as credenciais e tente novamente.', 500, error.fields, error);
        }
        throw error;
      }),
};
