import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearStoredSession, decodeToken, getStoredSession, storeSession } from './auth';

function createToken(payload: object): string {
  const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.signature`;
}

describe('auth session', () => {
  afterEach(() => {
    vi.useRealTimers();
    clearStoredSession();
  });

  it('decodes and stores a valid JWT for the current tab', () => {
    const token = createToken({ sub: 'admin@example.com', exp: Math.floor(Date.now() / 1000) + 3600 });

    expect(storeSession(token)).toMatchObject({ sub: 'admin@example.com' });
    expect(getStoredSession()).toMatchObject({ token, payload: { sub: 'admin@example.com' } });
  });

  it('rejects an expired JWT', () => {
    const token = createToken({ sub: 'admin@example.com', exp: Math.floor(Date.now() / 1000) - 1 });

    expect(() => storeSession(token)).toThrow('inválida ou expirada');
    expect(getStoredSession()).toBeNull();
  });

  it('rejects malformed payloads', () => {
    expect(decodeToken('not-a-jwt')).toBeNull();
    expect(decodeToken(createToken({ sub: 'missing-exp' }))).toBeNull();
  });
});
