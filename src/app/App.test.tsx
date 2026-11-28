import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '@/App';

beforeEach(() => {
  window.localStorage.clear();
  window.history.pushState({}, '', '/');
});

describe('application shell', () => {
  it('renders the overview with navigation and the demonstration notice', async () => {
    render(<App />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Security overview' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Overview');
    expect(screen.getByRole('note', { name: 'Demonstration data notice' })).toHaveTextContent(
      'Vendor ratings and assessment results are simulated',
    );
    expect(screen.getByRole('link', { name: 'Vendors' })).toHaveAttribute('href', '/vendors');
  });

  it('loads a direct vendors route', async () => {
    window.history.pushState({}, '', '/vendors');
    render(<App />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Vendors' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getAllByText('Aster Cloud').length).toBeGreaterThan(0);
  });

  it('shows the not-found page for an unknown route', async () => {
    window.history.pushState({}, '', '/missing-page');
    render(<App />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Page not found' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to overview' })).toHaveAttribute('href', '/');
  });
});
