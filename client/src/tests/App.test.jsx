import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    loading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  }),
}));

describe('Frontend Auth Components', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('validates empty login form fields before submission', () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();
  });

  it('shows admin secret input only when admin role is selected on RegisterPage', () => {
    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );

    expect(screen.queryByLabelText(/admin secret/i)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/account role/i), {
      target: { value: 'admin' },
    });

    expect(screen.getByLabelText(/admin secret/i)).toBeInTheDocument();
  });
});
