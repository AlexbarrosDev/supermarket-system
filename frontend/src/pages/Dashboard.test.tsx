import { render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { server } from '../test-server';
import { Dashboard } from './Dashboard';

describe('Dashboard', () => {
  it('counts and totals finalized sales only', async () => {
    server.use(
      http.get('*/api/sales', () => HttpResponse.json([
        { id: 1, saleDate: '2026-10-16T12:00:00Z', status: 'FINALIZED', client: { id: 1, name: 'CLIENTE' }, total: 10 },
        { id: 2, saleDate: '2026-10-16T13:00:00Z', status: 'CANCELED', client: { id: 1, name: 'CLIENTE' }, total: 99 },
      ])),
      http.get('*/api/products', () => HttpResponse.json([])),
      http.get('*/api/clients', () => HttpResponse.json([])),
    );

    render(<MemoryRouter><Dashboard /></MemoryRouter>);

    const salesLabel = await screen.findByText('Vendas finalizadas');
    expect(salesLabel.parentElement).toHaveTextContent('1');
    expect(screen.getByText(/R\$\s*10,00/)).toBeInTheDocument();
    expect(screen.queryByText(/R\$\s*109,00/)).not.toBeInTheDocument();
  });
});
