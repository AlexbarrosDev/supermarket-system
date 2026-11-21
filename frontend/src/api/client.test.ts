import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '../test-server';
import { api, emptyOnNotFound } from './client';

describe('API error normalization', () => {
  it('preserves validation fields returned by the backend', async () => {
    server.use(http.post('*/api/validation', () => HttpResponse.json({
      timestamp: '2026-10-16T00:00:00Z', status: 400, error: 'Bad Request', fields: { name: 'Mandatory name!' },
    }, { status: 400 })));

    await expect(api.post('/validation', {})).rejects.toMatchObject({
      status: 400,
      message: 'Mandatory name!',
      fields: { name: 'Mandatory name!' },
    });
  });

  it('preserves standard business error messages', async () => {
    server.use(http.delete('*/api/products/1', () => HttpResponse.json({
      status: 400, error: 'Bad Request', message: 'Product cannot be deleted because it has already been sold.',
    }, { status: 400 })));

    await expect(api.delete('/products/1')).rejects.toMatchObject({
      status: 400,
      message: 'Product cannot be deleted because it has already been sold.',
    });
  });

  it('normalizes only a requested collection 404 to an empty array', async () => {
    server.use(http.get('*/api/groups', () => HttpResponse.json({ status: 404, error: 'Not Found', message: 'No groups found' }, { status: 404 })));

    const result = await emptyOnNotFound(api.get('/groups').then((response) => response.data));
    expect(result).toEqual([]);
  });
});
