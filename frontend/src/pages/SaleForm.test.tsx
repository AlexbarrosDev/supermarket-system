import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { NotificationProvider } from '../contexts/NotificationContext';
import { server } from '../test-server';
import { SaleForm } from './SaleForm';

describe('SaleForm', () => {
  it('keeps a selected client valid after the display field loses focus again', async () => {
    server.use(
      http.get('*/api/products', () => HttpResponse.json([{ id: 1, name: 'ARROZ' }])),
      http.get('*/api/clients/1', () => HttpResponse.json({
        id: 1, name: 'CLIENTE TESTE', cpf: '52998224725', status: 'ACTIVE', phone: null,
        registrationDate: '2026-10-16T12:00:00Z',
        address: { id: 1, street: 'RUA A', number: '1', city: 'CIDADE', state: 'SP', zip: '18000000' },
      })),
    );
    const user = userEvent.setup();
    render(<NotificationProvider><MemoryRouter><SaleForm /></MemoryRouter></NotificationProvider>);

    const clientInput = await screen.findByLabelText('Cliente');
    await user.type(clientInput, '1');
    fireEvent.blur(clientInput);

    await screen.findByDisplayValue('CLIENTE TESTE (ID: 1)');
    fireEvent.blur(clientInput);

    expect(screen.getByDisplayValue('CLIENTE TESTE (ID: 1)')).toBeInTheDocument();
    expect(screen.queryByText(/ID numérico válido/)).not.toBeInTheDocument();
  });
});
