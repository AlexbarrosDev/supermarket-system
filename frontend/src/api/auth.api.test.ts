import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '../test-server';
import { authApi } from './auth.api';

describe('authApi', () => {
  it('returns the token from a successful login', async () => {
    server.use(http.post('*/api/auth/login', () => HttpResponse.json({ token: 'jwt-token' })));

    await expect(authApi.login({ login: 'admin@example.com', password: 'secret' })).resolves.toEqual({ token: 'jwt-token' });
  });

  it('normalizes the backend login failure', async () => {
    server.use(http.post('*/api/auth/login', () => HttpResponse.json({ status: 500, error: 'Internal Server Error' }, { status: 500 })));

    await expect(authApi.login({ login: 'admin@example.com', password: 'wrong' }))
      .rejects.toThrow('Não foi possível autenticar. Verifique as credenciais e tente novamente.');
  });
});
