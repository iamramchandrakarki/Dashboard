import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { downloadCsv } from '@/lib/csv';
import { AppStoreProvider } from '@/store/AppStoreProvider';
import ReportsPage from './ReportsPage';

vi.mock('@/lib/csv', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/csv')>();
  return { ...actual, downloadCsv: vi.fn() };
});

function renderPage() {
  return {
    user: userEvent.setup(),
    ...render(
      <MemoryRouter>
        <AppStoreProvider>
          <ReportsPage />
        </AppStoreProvider>
      </MemoryRouter>,
    ),
  };
}

beforeEach(() => {
  window.localStorage.clear();
  vi.mocked(downloadCsv).mockClear();
});

describe('reports workspace', () => {
  it('filters the portfolio and exports only matching vendor records', async () => {
    const { user } = renderPage();

    expect(screen.getByText(/24 vendors and \d+ assessments in scope/)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Region'), 'Europe');

    await waitFor(() => {
      expect(screen.getByText(/8 vendors and \d+ assessments in scope/)).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: 'Export vendor CSV' }));

    expect(downloadCsv).toHaveBeenCalledTimes(1);
    const [filename, contents] = vi.mocked(downloadCsv).mock.calls[0];
    expect(filename).toMatch(/^vendors-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(contents).toContain('Northstar Payments');
    expect(contents).not.toContain('Aster Cloud');
    expect(screen.getByRole('status')).toHaveTextContent('Exported 8 filtered vendors');
  });

  it('exports assessment records for the filtered vendor scope and period', async () => {
    const { user } = renderPage();
    await user.selectOptions(screen.getByLabelText('Region'), 'Europe');
    await user.selectOptions(screen.getByLabelText('Assessment outcome'), 'follow-up');
    await user.click(screen.getByRole('button', { name: 'Export assessment CSV' }));

    const [filename, contents] = vi.mocked(downloadCsv).mock.calls[0];
    expect(filename).toMatch(/^assessments-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(contents).toContain('Vendor,Review date,Assessor,Status,Simulated rating,Findings,Recorded,Vendor region');
    expect(contents).toContain('Follow-up required');
    expect(contents).not.toContain('Aster Cloud');
    expect(screen.getByRole('status')).toHaveTextContent(/Exported \d+ filtered assessment/);
  });

  it('shows regional exposure and handles an empty critical vendor scope', async () => {
    const { user } = renderPage();

    const regional = screen.getByRole('table');
    expect(within(regional).getByRole('row', { name: /Europe/ })).toHaveTextContent('Europe');
    expect(screen.getByRole('link', { name: 'Silverpine Health' })).toHaveAttribute(
      'href',
      '/vendors/ven-009',
    );

    await user.selectOptions(screen.getByLabelText('Risk tier'), 'low');
    expect(
      screen.getByText('No high or critical risk vendors match these filters.'),
    ).toBeInTheDocument();
  });

  it('clears report filters back to the full portfolio', async () => {
    const { user } = renderPage();
    await user.selectOptions(screen.getByLabelText('Region'), 'Europe');
    expect(screen.getByText('1 active')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByText(/24 vendors and \d+ assessments in scope/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear filters' })).toBeDisabled();
  });
});
