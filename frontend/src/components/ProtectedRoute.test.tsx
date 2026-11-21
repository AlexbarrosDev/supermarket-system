import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../contexts/auth-context';
import { ProtectedRoute } from './ProtectedRoute';

function renderRoutes(authenticated: boolean) {
  render(
    <AuthContext.Provider value={{ authenticated, userLogin: authenticated ? 'admin@example.com' : null, login: vi.fn(), logout: vi.fn() }}>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/login" element={<div>Tela de login</div>} />
          <Route element={<ProtectedRoute />}><Route path="/" element={<div>Área protegida</div>} /></Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('ProtectedRoute', () => {
  it('redirects unauthenticated users to login', () => {
    renderRoutes(false);
    expect(screen.getByText('Tela de login')).toBeInTheDocument();
  });

  it('renders protected content for authenticated users', () => {
    renderRoutes(true);
    expect(screen.getByText('Área protegida')).toBeInTheDocument();
  });
});
