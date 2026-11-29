import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { downloadCsv } from '@/lib/csv';
import { AppStoreProvider } from '@/store/AppStoreProvider';
import ReportsPage from './ReportsPage';

vi.mock('@/lib/csv', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/csv')>();
  return { ...actual, downloadCsv: vi.fn() };
});

function LocationProbe() {
  const location = useLocation();
  return <div data-testid='location'>{location.search}</div>;
}

function renderPage(initialEntries: string[] = ['/reports']) {
  return {
    user: userEvent.setup(),
    ...render(
      <MemoryRouter initialEntries={initialEntries}>
        <AppStoreProvider>
          <ReportsPage />
          <LocationProbe />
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

  it('restores report filters from the URL and keeps changes in the query string', async () => {
    const { user } = renderPage([
      '/reports?region=Europe&criticality=tier-1&risk=high&outcome=follow-up&from=2026-01-01&to=2026-12-31',
    ]);

    expect(screen.getByLabelText('Region')).toHaveValue('Europe');
    expect(screen.getByLabelText('Criticality')).toHaveValue('tier-1');
    expect(screen.getByLabelText('Risk tier')).toHaveValue('high');
    expect(screen.getByLabelText('Assessment outcome')).toHaveValue('follow-up');
    expect(screen.getByLabelText('Period from')).toHaveValue('2026-01-01');
    expect(screen.getByLabelText('Period to')).toHaveValue('2026-12-31');
    await user.selectOptions(screen.getByLabelText('Risk tier'), 'all');
    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent(
        '?region=Europe&criticality=tier-1&outcome=follow-up&from=2026-01-01&to=2026-12-31',
      );
    });
  });

  it('ignores malformed report query parameters without an error', () => {
    renderPage([
      '/reports?region=Mars&criticality=tier-9&risk=urgent&outcome=unknown&from=2026-02-30&to=soon',
    ]);

    expect(screen.getByLabelText('Region')).toHaveValue('all');
    expect(screen.getByLabelText('Risk tier')).toHaveValue('all');
    expect(screen.getByLabelText('Period from')).toHaveValue('');
    expect(screen.getByText(/24 vendors and \d+ assessments in scope/)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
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
